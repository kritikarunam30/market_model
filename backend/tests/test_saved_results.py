"""The files the public site reads match the API and the newest prices."""
import json

from export_results import OUTPUT_DIR, save_results


def test_saved_files_hold_exactly_what_the_api_returns(client, tmp_path):
    save_results(tmp_path)
    files = sorted(tmp_path.glob("*.json"))
    assert len(files) == 7
    for file in files:
        params = {"history_range": "all"} if file.stem == "risk-index" else {}
        assert json.loads(file.read_text()) == client.get(f"/api/{file.stem}", params=params).json(), file.name


def test_website_files_are_up_to_date(client):
    """If this fails, run `python export_results.py`."""
    newest = client.get("/api/risk-index").json()["current"]
    saved = json.loads((OUTPUT_DIR / "risk-index.json").read_text())["current"]
    assert (saved["date"], saved["risk_index"]) == (newest["date"], newest["risk_index"])
    assert len(list(OUTPUT_DIR.glob("*.json"))) == 7
