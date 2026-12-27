import logging
import os


def configure_logging() -> None:
    """Send the app's messages to the console, where hosting services collect them."""
    level_name = os.getenv("LOG_LEVEL", "INFO").strip().upper()
    level = logging.getLevelNamesMapping().get(level_name)

    logging.basicConfig(level=level or logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    if level is None:
        logging.getLogger(__name__).warning("Invalid LOG_LEVEL=%r; using INFO.", level_name)

    # The app logs each request itself, with the time it took.
    logging.getLogger("uvicorn.access").disabled = True
