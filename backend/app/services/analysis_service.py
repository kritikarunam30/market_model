import numpy as np
import pandas as pd
from statsmodels.tsa.api import VAR
from statsmodels.tsa.stattools import grangercausalitytests

SOURCE_LABELS = {
    "india": "India (Nifty 50)",
    "us": "US Market (S&P 500)",
    "fx": "USD/INR Exchange Rate",
    "global_vix": "Global Volatility Index",
}


def source_label(source: str | None) -> str | None:
    if source is None:
        return None
    return SOURCE_LABELS.get(source, source)

def prepare_analysis_data(prices: pd.DataFrame) -> pd.DataFrame:
    returns = prices[["india", "us", "fx", "global_vix"]].pct_change().dropna()
    return returns

def run_shock_response(prices: pd.DataFrame, horizon: int = 10, maxlags: int = 5) -> dict:
    """How India has tended to move after a 1% move in each other series.

    The model is linear, so a client can multiply these figures by the size of the shock.
    Each margin is a 95% range for the average response, not for what one day will do.
    """
    data = prepare_analysis_data(prices)
    results = VAR(data).fit(maxlags=maxlags, ic="aic")
    responses = results.irf(horizon)
    totals = responses.cum_effects
    errors = responses.cum_effect_stderr(orth=False)
    india = data.columns.get_loc("india")

    sources = []
    for code in ["us", "fx", "global_vix"]:
        column = data.columns.get_loc(code)
        sources.append({
            "source": source_label(code),
            "source_code": code,
            "largest_fall": round(float(data[code].min() * 100), 2),
            "largest_rise": round(float(data[code].max() * 100), 2),
            "total_response": [
                {
                    "day": day,
                    "effect": round(float(totals[day, india, column]), 5),
                    "margin": round(float(1.96 * errors[day, india, column]), 5),
                }
                for day in range(horizon + 1)
            ],
        })

    return {
        "horizon_days": horizon,
        # How far India's real daily moves usually land from the model's estimate, in %.
        "typical_daily_error": round(float(np.sqrt(results.sigma_u.loc["india", "india"]) * 100), 2),
        "sources": sources,
    }


def run_var_analysis(prices: pd.DataFrame, maxlags: int = 5) -> dict:
    data = prepare_analysis_data(prices)

    model = VAR(data)
    results = model.fit(maxlags=maxlags, ic="aic")

    lag_order = results.k_ar

    # Find strongest lagged influence on India from non-India series
    strongest_driver = None
    strongest_value = 0.0

    for variable in ["us", "fx", "global_vix"]:
        for lag in range(1, lag_order + 1):
            coeff_name = f"L{lag}.{variable}"
            coeff_value = results.params.loc[coeff_name, "india"] if coeff_name in results.params.index else 0.0

            if abs(coeff_value) > abs(strongest_value):
                strongest_value = coeff_value
                strongest_driver = {
                    "source": source_label(variable),
                    "source_code": variable,
                    "lag_days": lag,
                    "coefficient": float(coeff_value),
                }

    summary = {
        "lag_order": int(lag_order),
        "strongest_driver": strongest_driver,
        "interpretation": (
            f"Strongest estimated lagged influence on India comes from "
            f"{strongest_driver['source']} after {strongest_driver['lag_days']} day(s)."
            if strongest_driver else "No strong lagged driver identified."
        )
    }
    return summary

def run_granger_analysis(prices: pd.DataFrame, maxlag: int = 5) -> dict:
    data = prepare_analysis_data(prices)

    candidates = ["us", "fx", "global_vix"]
    best_source = None
    best_pvalue = 1.0
    best_lag = None

    us_best_pvalue = 1.0
    us_best_lag = None

    for source in candidates:
        # grangercausalitytests expects target first, source second in the dataframe
        test_data = data[["india", source]].dropna()
        results = grangercausalitytests(test_data, maxlag=maxlag, verbose=False)

        for lag in range(1, maxlag + 1):
            pvalue = results[lag][0]["ssr_ftest"][1]

            if source == "us" and pvalue < us_best_pvalue:
                us_best_pvalue = pvalue
                us_best_lag = lag

            if pvalue < best_pvalue:
                best_pvalue = pvalue
                best_source = source
                best_lag = lag

    if best_source is not None:
        best_source_label = source_label(best_source)
        interpretation = (
            f"{best_source_label} is the most likely statistical source of contagion into India, "
            f"with strongest Granger evidence at lag {best_lag} (p={best_pvalue:.4f})."
        )
    else:
        best_source_label = None
        interpretation = "No statistically meaningful contagion source identified."

    return {
        "top_source": best_source_label,
        "top_source_code": best_source,
        "best_lag": best_lag,
        "p_value": float(best_pvalue),
        "us_to_india_best_lag": us_best_lag,
        "us_to_india_p_value": float(us_best_pvalue),
        "interpretation": interpretation,
    }
