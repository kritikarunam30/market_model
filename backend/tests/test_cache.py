"""Results are reused until the price file changes."""
from concurrent.futures import ThreadPoolExecutor
from time import sleep

import pytest

from app.services.data_service import cache_until_data_changes


def test_calculates_once_for_many_visitors(price_file):
    calls = []

    @cache_until_data_changes
    def slow():
        calls.append(1)
        sleep(0.05)
        return "result"

    with ThreadPoolExecutor(8) as pool:
        answers = list(pool.map(lambda _: slow(), range(8)))
    assert answers == ["result"] * 8
    assert len(calls) == 1


def test_calculates_again_when_the_file_changes(price_file):
    rows = cache_until_data_changes(lambda: len(price_file.read_text().splitlines()))
    before = rows()
    price_file.write_text("\n".join(price_file.read_text().splitlines()[:-1]) + "\n")
    assert rows() == before - 1


def test_keeps_a_result_for_each_argument(price_file):
    double = cache_until_data_changes(lambda number: number * 2)
    assert [double(1), double(2), double(1)] == [2, 4, 2]


def test_does_not_remember_failures(price_file):
    outcomes = iter([ValueError("first try"), "second try"])

    @cache_until_data_changes
    def flaky():
        outcome = next(outcomes)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    with pytest.raises(ValueError, match="first try"):
        flaky()
    assert flaky() == "second try"
