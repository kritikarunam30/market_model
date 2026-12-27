import logging
import os
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.logging_setup import configure_logging
from app.routes.analysis import router as analysis_router
from app.routes.forecast import router as forecast_router
from app.routes.health import router as health_router
from app.routes.network import router as network_router
from app.routes.risk import router as risk_router
from app.routes.update import router as update_router
from app.services.data_service import DataUnavailableError

configure_logging()
logger = logging.getLogger(__name__)

app = FastAPI(title="Global Market Contagion & Systemic Risk Intelligence System")

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
env_origins = os.getenv("CORS_ALLOW_ORIGINS", "")
allowed_origins = [origin.strip() for origin in env_origins.split(",") if origin.strip()] or default_origins


@app.middleware("http")
async def log_requests(request: Request, call_next):
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        # Keep the reason in the log only. Visitors get a plain message.
        logger.exception("%s %s failed", request.method, request.url.path)
        response = JSONResponse({"detail": "Something went wrong on the server."}, status_code=500)
    elapsed_ms = (time.perf_counter() - started) * 1000
    logger.info("%s %s %s %.0f ms", request.method, request.url.path, response.status_code, elapsed_ms)
    return response


# Added after the one above so that they wrap it, and error responses get these headers too.
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(DataUnavailableError)
def data_unavailable(request: Request, exc: DataUnavailableError):
    logger.error("%s %s has no data: %s", request.method, request.url.path, exc)
    return JSONResponse({"detail": "Market data is not available right now."}, status_code=503)


@app.get("/")
def root():
    return {"message": "API is running"}


app.include_router(health_router, prefix="/api")
app.include_router(risk_router, prefix="/api")
app.include_router(analysis_router, prefix="/api")
app.include_router(forecast_router, prefix="/api")
app.include_router(network_router, prefix="/api")
app.include_router(update_router, prefix="/api")
