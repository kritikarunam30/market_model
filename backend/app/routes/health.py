import logging

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.routes.risk import get_risk_index
from app.services import data_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health")
def health():
    """The server is running. Says nothing about the data."""
    return {"status": "ok"}


@router.get("/ready")
def ready():
    """The server can answer with real results: the price file is there and gives a score."""
    # Without a file, asking for the score would start a slow download.
    if data_service.DATA_PATH.exists():
        try:
            current = get_risk_index()["current"]
            if current is not None:
                return {"status": "ok", "data_last_updated": current["date"].strftime("%Y-%m-%d")}
        except Exception:
            logger.exception("The readiness check could not calculate the risk score.")
    return JSONResponse({"status": "unavailable", "detail": "There is no usable market data."}, status_code=503)
