"""The daily download: retries, merging, and never damaging the saved prices."""
import pandas as pd
import pytest

import download_data
from app.services import market_download
from app.services.market_download import build_market_frame, collect_all_tickers, download_close_in_batches


def _prices(dates, **columns):
    return pd.DataFrame(columns, index=pd.DatetimeIndex(dates, name="Date"), dtype=float)


@pytest.fixture
def no_waiting(monkeypatch):
    monkeypatch.setattr(market_download.time, "sleep", lambda _seconds: None)


@pytest.fixture
def old_file(price_file, monkeypatch):
    """Prices that are a few days behind, in a folder the script can write to."""
    price_file.write_text("\n".join(price_file.read_text().splitlines()[:-3]) + "\n")
    monkeypatch.chdir(price_file.parents[1])
    return price_file


def test_tries_again_after_an_error_and_an_empty_answer(no_waiting, monkeypatch):
    answers = iter([ConnectionError("busy"), pd.DataFrame(), _prices(["2026-01-05"], Close=[10])])

    def download(*_args, **_kwargs):
        answer = next(answers)
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr(market_download.yf, "download", download)
    close, failed = download_close_in_batches(["^NSEI"], start="2026-01-01")
    assert close["^NSEI"].tolist() == [10]
    assert failed == []


def test_lists_tickers_that_never_answer(no_waiting, monkeypatch):
    monkeypatch.setattr(market_download.yf, "download", lambda *_args, **_kwargs: pd.DataFrame())
    close, failed = download_close_in_batches(["A", "B"], start="2026-01-01")
    assert close.empty
    assert failed == ["A", "B"]


def test_ignores_a_setting_that_is_not_a_number(monkeypatch):
    monkeypatch.setenv("MARKET_DL_BATCH_SIZE", "lots")
    assert market_download._env_int("MARKET_DL_BATCH_SIZE", default=4) == 4


def test_each_ticker_is_downloaded_once():
    tickers = collect_all_tickers()
    assert len(tickers) == len(set(tickers))


def test_uses_the_second_ticker_when_the_first_has_no_data():
    close = _prices(["2026-01-05"], **{"^IN10YB": [None], "IN10Y.B": [6.5]})
    market_data, missing = build_market_frame(close)
    assert market_data["india_bond_close"].tolist() == [6.5]
    assert "india_equity_close" in missing


def test_merge_carries_prices_over_a_holiday_and_rebuilds_aliases():
    existing = _prices(["2026-01-05"], india_equity_close=[100], us_equity_close=[50], india=[100], us=[50])
    new = _prices(["2026-01-06", "2026-01-07"], india_equity_close=[None, 102], us_equity_close=[51, 52])
    merged = download_data.merge_market_data(existing, new)
    assert merged["india_equity_close"].tolist() == [100, 100, 102]
    assert merged["india"].tolist() == [100, 100, 102]
    assert merged["us"].tolist() == [50, 51, 52]


def test_merge_does_not_fill_a_long_gap():
    days = pd.bdate_range("2026-01-05", periods=download_data.MAX_HOLIDAY_FILL_ROWS + 3)
    existing = _prices(days[:1], india_equity_close=[100], us_equity_close=[50])
    new = _prices(days[1:], us_equity_close=[51] * (len(days) - 1))
    merged = download_data.merge_market_data(existing, new)
    assert merged["india_equity_close"].isna().sum() == 2


def test_merge_ignores_a_series_the_file_has_no_history_for():
    existing = _prices(["2026-01-05"], india_equity_close=[100])
    new = _prices(["2026-01-06"], india_equity_close=[101], uk_bond_close=[4])
    merged = download_data.merge_market_data(existing, new)
    assert "uk_bond_close" not in merged.columns
    assert merged["india_equity_close"].tolist() == [100, 101]


@pytest.mark.parametrize("answer", ["nothing", "one series missing"])
def test_a_failed_download_leaves_the_file_alone(old_file, monkeypatch, answer):
    before = old_file.read_bytes()
    everything = _prices(["2026-12-24"], **{ticker: [1] for ticker in collect_all_tickers()})
    close = pd.DataFrame() if answer == "nothing" else everything.drop(columns="^NSEI")
    monkeypatch.setattr(download_data, "download_close_in_batches", lambda *_args, **_kwargs: (close, []))
    with pytest.raises(SystemExit, match="was not changed"):
        download_data.main()
    assert old_file.read_bytes() == before


def test_an_update_adds_days_and_keeps_old_rows_exactly(old_file, monkeypatch):
    before = old_file.read_text().splitlines()
    new_day = pd.Timestamp(before[-1].split(",")[0]) + pd.offsets.BDay(1)
    close = _prices([new_day], **{ticker: [1] for ticker in collect_all_tickers()})
    monkeypatch.setattr(download_data, "download_close_in_batches", lambda *_args, **_kwargs: (close, []))
    download_data.main()
    after = old_file.read_text().splitlines()
    assert after[:-1] == before
    assert after[-1].startswith(new_day.strftime("%Y-%m-%d"))
