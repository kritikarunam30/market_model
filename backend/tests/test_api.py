"""The public API: addresses, field names and what happens when something is wrong."""
import pytest

from app.routes import risk

# Fields that clients may rely on. Adding one is fine. Removing or renaming one is not.
FIELDS = {
    "/api/risk-index": {"current", "history"},
    "/api/var-analysis": {"lag_order", "strongest_driver", "interpretation"},
    "/api/shock-response": {"horizon_days", "typical_daily_error", "sources"},
    "/api/granger-analysis": {
        "top_source", "top_source_code", "best_lag", "p_value",
        "us_to_india_best_lag", "us_to_india_p_value", "interpretation",
    },
    "/api/ml-forecast": {
        "data_last_updated", "current_risk", "predicted_change", "forecast_next_day_risk", "method",
        "feature_importance", "confidence_note", "top_features_affecting_forecast", "shap_values",
    },
    "/api/ml-forecast-metrics": {
        "detail", "mae", "baseline_mae", "rmse", "mape", "directional_accuracy", "n_train", "n_test",
        "test_start_date", "test_end_date", "feature_count", "model_params",
    },
    "/api/contagion-network": {"nodes", "edges"},
}

LEGACY_FIELDS = {
    "india_volatility_contribution", "fx_contribution", "vix_contribution",
    "drawdown_contribution", "correlation_contribution",
}


@pytest.mark.parametrize("address", FIELDS)
def test_keeps_its_fields(client, address):
    response = client.get(address)
    assert response.status_code == 200
    assert FIELDS[address] <= response.json().keys()


def test_risk_index_keeps_its_details_and_legacy_fields(client):
    result = client.get("/api/risk-index").json()
    current_fields = {"date", "risk_index", "risk_label", "breakdown", "market_macro_scores", "context"}
    assert current_fields <= result["current"].keys()
    assert LEGACY_FIELDS <= result["current"]["breakdown"].keys()
    assert LEGACY_FIELDS <= result["history"][-1].keys()
    assert len(result["history"]) == 120


def test_whole_history_is_longer_and_ends_on_the_same_day(client):
    recent = client.get("/api/risk-index").json()
    everything = client.get("/api/risk-index?history_range=all").json()
    assert everything["current"] == recent["current"]
    assert len(everything["history"]) > 2000
    assert everything["history"][-1]["date"] == recent["history"][-1]["date"]


def test_refuses_an_unknown_history_range(client):
    assert client.get("/api/risk-index?history_range=forever").status_code == 422


def test_root_and_health_answers_are_unchanged(client):
    assert client.get("/").json() == {"message": "API is running"}
    assert client.get("/api/health").json() == {"status": "ok"}


def test_ready_reports_the_newest_day(client):
    response = client.get("/api/ready")
    newest = client.get("/api/risk-index").json()["current"]["date"][:10]
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "data_last_updated": newest}


@pytest.mark.parametrize("problem", ["missing", "header only", "not a price file", "empty file"])
def test_not_ready_without_usable_prices(client, price_file, problem):
    if problem == "missing":
        price_file.unlink()
    elif problem == "header only":
        price_file.write_text(price_file.read_text().splitlines()[0] + "\n")
    elif problem == "not a price file":
        price_file.write_text("<html>rate limited</html>\n")
    else:
        price_file.write_text("")
    response = client.get("/api/ready")
    assert response.status_code == 503
    assert response.json()["status"] == "unavailable"
    assert client.get("/api/health").status_code == 200


def test_says_when_prices_cannot_be_read(client, price_file):
    price_file.write_text("")
    response = client.get("/api/ml-forecast")
    assert response.status_code == 503
    assert response.json() == {"detail": "Market data is not available right now."}


def test_unexpected_errors_are_logged_but_not_shown(client, price_file, monkeypatch, caplog):
    def fail(_prices):
        raise RuntimeError("private detail")

    monkeypatch.setattr(risk, "compute_risk_index", fail)
    response = client.get("/api/risk-index", headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 500
    assert response.json() == {"detail": "Something went wrong on the server."}
    # Without this header a browser hides the answer from the site.
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "private detail" in caplog.text


def test_only_allowed_sites_may_read_the_api(client):
    assert "access-control-allow-origin" not in client.get("/api/health", headers={"Origin": "https://evil.example"}).headers


def test_large_answers_are_compressed(client):
    response = client.get("/api/risk-index?history_range=all", headers={"Accept-Encoding": "gzip"})
    assert response.headers["content-encoding"] == "gzip"
