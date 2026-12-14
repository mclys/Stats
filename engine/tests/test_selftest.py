import json
import math

import pytest
from scipy import stats

from stats_engine.dispatch import dispatch


def test_selftest_matches_hand_calculation():
    # a=[1,2,3,4,5], b=[2,4,6,8,10]; Welch met de hand:
    # t = (3-6)/sqrt(2.5/5 + 10/5) = -3/sqrt(2.5); df = 6.25/(0.0625+1)
    out = json.loads(dispatch("selftest", "{}"))
    assert out["ok"] is True
    v = out["value"]
    assert v["ok"] is True
    assert v["t"] == pytest.approx(-3 / math.sqrt(2.5), abs=1e-12)
    assert v["df"] == pytest.approx(6.25 / 1.0625, abs=1e-12)
    assert v["p"] == pytest.approx(
        2 * stats.t.sf(3 / math.sqrt(2.5), 6.25 / 1.0625), abs=1e-12
    )


def test_versions_lists_all_libraries():
    v = json.loads(dispatch("versions", "{}"))["value"]
    assert set(v) == {"python", "numpy", "scipy", "pandas", "statsmodels", "engine"}
    assert all(isinstance(x, str) and x for x in v.values())
