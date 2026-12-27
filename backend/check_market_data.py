"""Check that the dashboard works with the current data/market_data.csv.

The daily update runs this before saving new prices, so a bad download never reaches
the site. Exits with an error that says what is wrong.
"""
import json
from datetime import date

import pandas as pd
from fastapi.encoders import jsonable_encoder

from app.routes.analysis import get_granger_analysis, get_shock_response, get_var_analysis
from app.routes.forecast import get_ml_forecast, get_ml_forecast_metrics
from app.routes.network import get_contagion_network
from app.routes.risk import get_risk_index
from app.services.data_service import DATA_PATH

# Longer than any weekend or holiday closure, so older data means updates have stopped.
MAX_AGE_DAYS = 7
EXPECTED_MARKETS = 6


def find_problems() -> list[str]:
    problems: list[str] = []

    raw = pd.read_csv(DATA_PATH, parse_dates=["Date"], index_col="Date")
    last_day = raw.index.max()
    incomplete = int(raw.tail(30).isna().any(axis=1).sum())
    if incomplete:
        problems.append(f"{incomplete} of the last 30 rows have gaps")

    age = (date.today() - last_day.date()).days
    if age > MAX_AGE_DAYS:
        problems.append(f"the newest prices are {age} days old")

    results = {
        "risk index": get_risk_index(),
        "VAR analysis": get_var_analysis(),
        "Granger analysis": get_granger_analysis(),
        "shock response": get_shock_response(),
        "forecast": get_ml_forecast(),
        "forecast metrics": get_ml_forecast_metrics(),
        "network": get_contagion_network(),
    }
    for name, result in results.items():
        try:
            # The API cannot send NaN or infinity, so neither may appear in a result.
            json.dumps(jsonable_encoder(result), allow_nan=False)
        except ValueError as exc:
            problems.append(f"{name} has an invalid number: {exc}")

    current = results["risk index"]["current"]
    if current is None or pd.Timestamp(current["date"]) != last_day:
        problems.append("the risk index does not reach the newest day")
    if results["forecast"]["method"] != "xgboost_regressor":
        problems.append("the forecast fell back to the last value")
    if len(results["network"]["edges"]) != EXPECTED_MARKETS:
        problems.append(f"the network has {len(results['network']['edges'])} markets, not {EXPECTED_MARKETS}")

    if not problems:
        print(f"OK: data to {last_day.date()}, risk index {current['risk_index']} ({current['risk_label']})")
    return problems


if __name__ == "__main__":
    found = find_problems()
    if found:
        raise SystemExit("Data check failed: " + "; ".join(found))
