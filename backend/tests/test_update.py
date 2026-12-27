"""The Update data button: who may use it, and what it does to the live file."""
import subprocess

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import update_service


@pytest.fixture(autouse=True)
def _fresh_status(monkeypatch):
    monkeypatch.setattr(update_service, "_status", {"state": "idle", "message": None})


@pytest.fixture
def started(monkeypatch):
    """Counts updates instead of running them."""
    calls = []
    monkeypatch.setattr("app.routes.update.start_update", lambda: calls.append(1) or True)
    return calls


@pytest.fixture
def scripts(price_file, monkeypatch):
    """Stands in for the download and check scripts. Each entry is (exit code, error, new file text)."""
    plan = {}

    def run(name, folder):
        code, error, text = plan[name]
        if text is not None:
            (folder / update_service.DATA_PATH).write_text(text)
        return subprocess.CompletedProcess(name, code, stdout="", stderr=error)

    monkeypatch.setattr(update_service, "_run_script", run)
    monkeypatch.chdir(price_file.parents[1])
    return plan


@pytest.mark.parametrize(
    ("computer", "headers"),
    [
        ("203.0.113.9", {}),
        ("127.0.0.1", {"X-Forwarded-For": "203.0.113.9"}),
        ("127.0.0.1", {"Forwarded": "for=203.0.113.9"}),
        ("127.0.0.1", {"Origin": "https://evil.example"}),
    ],
)
def test_visitors_cannot_start_an_update(started, computer, headers):
    client = TestClient(app, client=(computer, 50000))
    assert client.get("/api/data-update", headers=headers).json() == {"allowed": False}
    assert client.post("/api/data-update", headers=headers).status_code == 403
    assert started == []


def test_this_computer_can_start_an_update(started):
    client = TestClient(app, client=("127.0.0.1", 50000))
    response = client.post("/api/data-update", headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 202
    assert response.json()["allowed"] is True
    assert started == [1]


def test_only_one_update_runs_at_a_time():
    update_service._status["state"] = "running"
    assert update_service.start_update() is False


def test_good_prices_replace_the_live_file(scripts, price_file):
    scripts["download_data.py"] = (0, "", "new prices")
    scripts["check_market_data.py"] = (0, "", None)
    update_service._run_update()
    assert update_service.get_update_status()["state"] == "succeeded"
    assert price_file.read_text() == "new prices"


@pytest.mark.parametrize("failing", ["download_data.py", "check_market_data.py"])
def test_a_failed_step_leaves_the_live_file_alone(scripts, price_file, failing):
    before = price_file.read_bytes()
    scripts["download_data.py"] = (0, "", "bad prices")
    scripts["check_market_data.py"] = (0, "", None)
    scripts[failing] = (1, "details\nthe reason\n", "bad prices")
    update_service._run_update()
    assert update_service.get_update_status() == {"state": "failed", "message": "the reason"}
    assert price_file.read_bytes() == before
    assert not list(price_file.parent.glob("*.new"))
