from fastapi import APIRouter

from app.services.analysis_service import run_granger_analysis, run_shock_response, run_var_analysis
from app.services.data_service import cache_until_data_changes, fetch_market_data

router = APIRouter()


@router.get("/var-analysis")
@cache_until_data_changes
def get_var_analysis():
    prices = fetch_market_data()
    return run_var_analysis(prices)


@router.get("/shock-response")
@cache_until_data_changes
def get_shock_response():
    prices = fetch_market_data()
    return run_shock_response(prices)


@router.get("/granger-analysis")
@cache_until_data_changes
def get_granger_analysis():
    prices = fetch_market_data()
    return run_granger_analysis(prices)
