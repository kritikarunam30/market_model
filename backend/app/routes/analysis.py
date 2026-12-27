from fastapi import APIRouter
from app.services.data_service import fetch_market_data
from app.services.analysis_service import run_var_analysis, run_granger_analysis, run_shock_response

router = APIRouter()

@router.get("/var-analysis")
def get_var_analysis():
    prices = fetch_market_data()
    return run_var_analysis(prices)

@router.get("/shock-response")
def get_shock_response():
    prices = fetch_market_data()
    return run_shock_response(prices)

@router.get("/granger-analysis")
def get_granger_analysis():
    prices = fetch_market_data()
    return run_granger_analysis(prices)