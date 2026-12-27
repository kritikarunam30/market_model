"""Runs the market data update from the dashboard, for use on your own computer only."""
import logging
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

from app.services.data_service import DATA_PATH

logger = logging.getLogger(__name__)

BACKEND_DIR = Path(__file__).resolve().parents[2]
# The download retries each batch with pauses, so allow well beyond its usual 30 seconds.
STEP_TIMEOUT_SECONDS = 600

_lock = threading.Lock()
_status = {"state": "idle", "message": None}


def get_update_status() -> dict:
    return dict(_status)


def start_update() -> bool:
    """Start an update in the background. Returns False if one is already running."""
    with _lock:
        if _status["state"] == "running":
            return False
        _set_status("running", "Downloading new prices…")
    threading.Thread(target=_run_update, daemon=True).start()
    return True


def _set_status(state: str, message: str) -> None:
    _status.update(state=state, message=message)
    logger.log(logging.ERROR if state == "failed" else logging.INFO, "Data update %s: %s", state, message)


def _run_script(name: str, folder: Path) -> subprocess.CompletedProcess:
    return subprocess.run(
        [sys.executable, str(BACKEND_DIR / name)],
        cwd=folder,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=STEP_TIMEOUT_SECONDS,
    )


def _failure_reason(result: subprocess.CompletedProcess) -> str:
    lines = [line.strip() for line in result.stderr.splitlines() if line.strip()]
    return lines[-1] if lines else "The update stopped without saying why."


def _replace_file(source: Path, target: Path) -> None:
    # Windows refuses to replace a file while another request is reading it.
    for attempt in range(20):
        try:
            source.replace(target)
            return
        except PermissionError:
            if attempt == 19:
                raise
            time.sleep(0.25)


def _run_update() -> None:
    """Update and check a copy, so the live file only changes once the new data works."""
    data_path = DATA_PATH.resolve()
    staged = data_path.with_suffix(".csv.new")
    try:
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            copy = folder / DATA_PATH
            copy.parent.mkdir()
            before = data_path.read_bytes()
            copy.write_bytes(before)

            download = _run_script("download_data.py", folder)
            if download.returncode != 0:
                _set_status("failed", _failure_reason(download))
                return
            if copy.read_bytes() == before:
                _set_status("succeeded", "The data is already up to date.")
                return

            _set_status("running", "Checking the new prices…")
            check = _run_script("check_market_data.py", folder)
            if check.returncode != 0:
                _set_status("failed", _failure_reason(check))
                return

            shutil.copyfile(copy, staged)
            _replace_file(staged, data_path)
        _set_status("succeeded", "New prices saved.")
    except subprocess.TimeoutExpired:
        _set_status("failed", "The update took too long and was stopped.")
    except Exception as exc:
        logger.exception("The data update stopped unexpectedly.")
        _set_status("failed", f"The update failed: {exc}")
    finally:
        staged.unlink(missing_ok=True)
