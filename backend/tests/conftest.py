import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import data_service

REAL_DATA = Path(__file__).resolve().parents[1] / "data" / "market_data.csv"


@pytest.fixture(autouse=True)
def _use_real_prices(monkeypatch):
    """Find the project's price file from any folder. Tests must never write to it."""
    monkeypatch.setattr(data_service, "DATA_PATH", REAL_DATA)


@pytest.fixture
def price_file(tmp_path, monkeypatch):
    """A copy of the price file that a test may change."""
    copy = tmp_path / "data" / "market_data.csv"
    copy.parent.mkdir()
    shutil.copyfile(REAL_DATA, copy)
    monkeypatch.setattr(data_service, "DATA_PATH", copy)
    return copy


@pytest.fixture
def client():
    # Report server errors as responses, the way a browser sees them.
    return TestClient(app, raise_server_exceptions=False)
