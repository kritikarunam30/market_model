"""Save every result the website shows as a file, so the public site needs no server.

The daily update runs this after the new prices pass their check. The website reads the
files from frontend/public/data. Each one holds exactly what the matching API address returns.
"""
import argparse
import json
from pathlib import Path

from fastapi.encoders import jsonable_encoder

from app.routes.analysis import get_granger_analysis, get_shock_response, get_var_analysis
from app.routes.forecast import get_ml_forecast, get_ml_forecast_metrics
from app.routes.network import get_contagion_network
from app.routes.risk import get_risk_index

OUTPUT_DIR = Path(__file__).resolve().parents[1] / "frontend" / "public" / "data"


def build_results() -> dict[str, dict]:
    """Results by API address. The website asks for the whole risk history, so save that one."""
    return {
        "risk-index": get_risk_index("all"),
        "var-analysis": get_var_analysis(),
        "granger-analysis": get_granger_analysis(),
        "shock-response": get_shock_response(),
        "ml-forecast": get_ml_forecast(),
        "ml-forecast-metrics": get_ml_forecast_metrics(),
        "contagion-network": get_contagion_network(),
    }


def save_results(folder: Path) -> None:
    # Build everything first, so a failure part way through leaves the old files alone.
    texts = {
        name: json.dumps(jsonable_encoder(result), allow_nan=False, separators=(",", ":"))
        for name, result in build_results().items()
    }
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in texts.items():
        (folder / f"{name}.json").write_text(text + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=OUTPUT_DIR, help="Folder to save the files in")
    output = parser.parse_args().output
    save_results(output)
    print(f"Saved the results to {output}")
