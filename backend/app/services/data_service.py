import logging
import threading
from collections.abc import Callable
from functools import wraps
from pathlib import Path
from typing import ParamSpec, TypeVar

import pandas as pd

from app.services.market_download import build_market_frame, collect_all_tickers, download_close_in_batches

logger = logging.getLogger(__name__)

DATA_PATH = Path("data/market_data.csv")

LEGACY_ALIAS_MAP = {
    "india": "india_equity_close",
    "india_vix": "india_vix_close",
    "fx": "india_fx_close",
    "us": "us_equity_close",
    "global_vix": "us_vix_close",
}

P = ParamSpec("P")
R = TypeVar("R")


class DataUnavailableError(ValueError):
    """There are no usable prices, so nothing can be calculated."""


def fetch_market_data(start: str = "2018-01-01", end: str | None = None) -> pd.DataFrame:
    if DATA_PATH.exists():
        return _read_market_data()

    close, failed_tickers = download_close_in_batches(collect_all_tickers(), start=start, end=end)

    if close.empty:
        raise DataUnavailableError(
            "No market data downloaded. Yahoo may be rate-limiting. "
            "Batched retries were attempted; try again later or pre-populate data/market_data.csv."
        )

    if failed_tickers:
        logger.warning("Ticker batches failed after retries: %s", ", ".join(failed_tickers))

    market_data, missing_series = build_market_frame(close)
    if missing_series:
        logger.warning("Missing or unavailable market series skipped: %s", ", ".join(missing_series))

    if market_data.empty:
        raise DataUnavailableError("No valid market series were available from Yahoo Finance.")

    for alias, canonical in LEGACY_ALIAS_MAP.items():
        if canonical in market_data.columns:
            market_data[alias] = market_data[canonical]

    market_data = market_data.dropna(how="all")

    DATA_PATH.parent.mkdir(exist_ok=True)
    market_data.to_csv(DATA_PATH)

    return market_data


def _read_market_data() -> pd.DataFrame:
    try:
        prices = pd.read_csv(DATA_PATH, parse_dates=["Date"], index_col="Date").dropna()
    except ValueError as exc:
        raise DataUnavailableError(f"{DATA_PATH} could not be read: {exc}") from exc

    if prices.empty:
        raise DataUnavailableError(f"{DATA_PATH} has no complete rows")
    return prices


def _data_version() -> tuple[int, int] | None:
    """Changes whenever the price file does. None if there is no file."""
    try:
        details = DATA_PATH.stat()
    except FileNotFoundError:
        return None
    return details.st_mtime_ns, details.st_size


def cache_until_data_changes(func: Callable[P, R]) -> Callable[P, R]:
    """Reuse a result until the price file changes, since the same prices give the same answer.

    Visitors who arrive while a result is being calculated wait for it, rather than each
    starting the same work.
    """
    lock = threading.Lock()
    results: dict = {}
    version: tuple[int, int] | None = None

    @wraps(func)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        nonlocal version
        with lock:
            current = _data_version()
            if current != version:
                results.clear()
                version = current
            key = (args, tuple(sorted(kwargs.items())))
            if key not in results:
                result = func(*args, **kwargs)
                if current is None:
                    return result
                results[key] = result
            return results[key]

    return wrapper
