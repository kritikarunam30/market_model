"""Adds new closing prices to data/market_data.csv. Changes nothing if the download fails."""
import logging
from pathlib import Path

import pandas as pd

from app.services.data_service import LEGACY_ALIAS_MAP
from app.services.market_download import build_market_frame, collect_all_tickers, download_close_in_batches

# Re-download this many recent days on every update, so values that were carried
# over a holiday, or revised later, are replaced by the real ones.
REFRESH_OVERLAP_DAYS = 14

# Longest run of closed days to carry a price over. Beyond this it is missing data.
MAX_HOLIDAY_FILL_ROWS = 10


def merge_market_data(existing: pd.DataFrame | None, new: pd.DataFrame) -> pd.DataFrame:
    """Combine downloaded rows with the existing file, without gaps the app would drop.

    The app ignores any row with an empty cell, so days when only some markets were
    open carry the last price forward, and the legacy alias columns are always rebuilt.
    """
    if existing is not None and not existing.empty:
        # Ignore series the file has no history for: an almost empty column would make
        # every older row incomplete.
        columns = [
            col for col in existing.columns
            if LEGACY_ALIAS_MAP.get(col) not in existing.columns
        ]
        merged = new.reindex(columns=columns).combine_first(existing[columns])[columns]
    else:
        merged = new.copy()

    merged = merged.sort_index().ffill(limit=MAX_HOLIDAY_FILL_ROWS)

    for alias, canonical in LEGACY_ALIAS_MAP.items():
        if canonical in merged.columns:
            merged[alias] = merged[canonical]

    return merged


def main() -> None:
    data_dir = Path("data")
    data_dir.mkdir(exist_ok=True)
    data_file = data_dir / "market_data.csv"

    existing_data: pd.DataFrame | None = None
    start_date = "2018-01-01"
    today = pd.Timestamp.today().normalize()
    yesterday = today - pd.Timedelta(days=1)

    if data_file.exists():
        # Exact parsing, so saving again leaves rows that did not change exactly as they were.
        existing_data = pd.read_csv(
            data_file, parse_dates=["Date"], index_col="Date", float_precision="round_trip"
        )
        existing_data.index = pd.to_datetime(existing_data.index, errors="coerce")
        existing_data = existing_data[~existing_data.index.isna()]

        if existing_data.empty:
            existing_data = None
        else:
            last_date = existing_data.index.max().normalize()

            # Ensure we only download data up to yesterday, the last completed day
            if last_date >= yesterday:
                print("market_data.csv is already up to date; no new dates to download.")
                print(existing_data.tail())
                return

            start_date = (last_date - pd.Timedelta(days=REFRESH_OVERLAP_DAYS)).strftime("%Y-%m-%d")

    # Yahoo treats the end date as exclusive, so this returns data up to yesterday.
    end_date = today.strftime("%Y-%m-%d")

    close, failed_tickers = download_close_in_batches(collect_all_tickers(), start=start_date, end=end_date)

    if close.empty:
        if existing_data is not None:
            raise SystemExit(
                "Update failed: Yahoo returned no data (likely rate limit). "
                "market_data.csv was not changed. Try again later."
            )
        raise ValueError(
            "Download failed for all batches (likely rate limit). "
            "Try again later; batching/retries were already applied."
        )

    market_data, missing_series = build_market_frame(close)

    if existing_data is not None:
        # The window always overlaps known trading days, so an empty series here means a
        # failed download, not a holiday. Saving would record made-up flat prices.
        failed_series = [series for series in missing_series if series in existing_data.columns]
        if failed_series:
            raise SystemExit(
                "Update failed: no data for " + ", ".join(failed_series) + ". "
                "market_data.csv was not changed. Try again later."
            )
    elif market_data.empty:
        raise ValueError("No valid market series available. Try again later.")

    market_data = merge_market_data(existing_data, market_data.dropna(how="all"))

    if failed_tickers:
        print("Ticker batches that failed after retries:")
        for ticker in failed_tickers:
            print(f"- {ticker}")

    if missing_series:
        print("Missing or unavailable series skipped:")
        for series in missing_series:
            print(f"- {series}")

    added = market_data if existing_data is None else market_data[market_data.index > existing_data.index.max()]
    incomplete = added[added.isna().any(axis=1)]
    print(f"New rows: {len(added)}")
    if not incomplete.empty:
        gaps = ", ".join(incomplete.columns[incomplete.isna().any()])
        print(f"Warning: the app will skip {len(incomplete)} of them, which have gaps in: {gaps}")

    market_data.to_csv(data_file)
    print("Saved to data/market_data.csv")
    print(market_data.tail())


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    main()
