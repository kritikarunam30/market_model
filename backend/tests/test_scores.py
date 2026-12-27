"""The numbers on the dashboard agree with each other and stay in range."""
import pandas as pd
import pytest

from app.routes.risk import RISK_WEIGHTS, get_risk_index
from app.services.data_service import fetch_market_data
from app.services.forecast_service import run_xgboost_forecast
from app.services.risk_service import (
    RISK_COMPONENT_WEIGHTS,
    SIGNAL_WEIGHTS,
    compute_drawdown,
    compute_risk_index,
    minmax_series,
)


def test_weights_add_up_to_one():
    for weights in (RISK_WEIGHTS, RISK_COMPONENT_WEIGHTS, SIGNAL_WEIGHTS):
        assert sum(weights.values()) == pytest.approx(1)
    assert sorted(RISK_WEIGHTS.values()) == sorted(RISK_COMPONENT_WEIGHTS.values())


def test_scaling_runs_from_0_to_100():
    assert minmax_series(pd.Series([10.0, 20.0, 15.0])).tolist() == [0, 100, 50]


def test_scaling_a_flat_series_gives_the_middle():
    assert minmax_series(pd.Series([7.0, 7.0])).tolist() == [50, 50]


def test_drawdown_measures_the_fall_from_the_peak():
    assert compute_drawdown(pd.Series([100.0, 80.0, 120.0, 90.0])).tolist() == [0, -0.2, 0, -0.25]


def test_scores_stay_in_range_and_match_their_label():
    scores = compute_risk_index(fetch_market_data())
    assert scores["risk_index"].between(0, 100).all()
    assert (scores.loc[scores["risk_index"] <= 33, "risk_label"] == "Low").all()
    assert (scores.loc[scores["risk_index"] > 66, "risk_label"] == "High").all()


def test_parts_add_up_to_the_score():
    current = get_risk_index()["current"]
    parts = [value for name, value in current["breakdown"].items() if name.endswith("_contribution_value")]
    assert len(parts) == 5
    assert sum(parts) == pytest.approx(current["risk_index"], abs=0.05)


def test_movers_add_up_to_the_change():
    context = get_risk_index()["current"]["context"]
    for period, change in context["changes"].items():
        assert sum(context["component_changes"][period].values()) == pytest.approx(change, abs=0.05)


def test_forecast_starts_from_the_newest_day():
    prices = fetch_market_data()
    forecast = run_xgboost_forecast(prices)
    newest = compute_risk_index(prices).iloc[-1]
    assert forecast["method"] == "xgboost_regressor"
    assert forecast["data_last_updated"] == newest["date"].strftime("%Y-%m-%d")
    assert forecast["current_risk"] == round(newest["risk_index"], 2)
    assert 0 <= forecast["forecast_next_day_risk"] <= 100


def test_forecast_falls_back_when_there_is_little_history():
    forecast = run_xgboost_forecast(fetch_market_data().tail(80))
    assert forecast["method"] == "fallback_last_value"
    assert forecast["forecast_next_day_risk"] == forecast["current_risk"]
