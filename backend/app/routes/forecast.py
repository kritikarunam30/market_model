from fastapi import APIRouter

from app.services.data_service import cache_until_data_changes, fetch_market_data
from app.services.forecast_service import compute_xgboost_forecast_metrics, run_xgboost_forecast

router = APIRouter()


@router.get("/ml-forecast")
@cache_until_data_changes
def get_ml_forecast():
    prices = fetch_market_data()
    return run_xgboost_forecast(prices)


@router.get("/ml-forecast-metrics")
@cache_until_data_changes
def get_ml_forecast_metrics():
    prices = fetch_market_data()
    return compute_xgboost_forecast_metrics(prices)
