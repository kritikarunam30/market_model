from fastapi import APIRouter

from app.services.data_service import cache_until_data_changes, fetch_market_data
from app.services.network_service import build_network

router = APIRouter()


@router.get("/contagion-network")
@cache_until_data_changes
def get_contagion_network():
    prices = fetch_market_data()
    return build_network(prices)
