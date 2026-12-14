"""Proefberekening en versies: bewijs dat de rekenmotor echt rekent."""

from __future__ import annotations

import math
import platform

from .dispatch import register


@register("selftest")
def selftest(args: dict) -> dict:
    from scipy import stats

    a = [1.0, 2.0, 3.0, 4.0, 5.0]
    b = [2.0, 4.0, 6.0, 8.0, 10.0]
    result = stats.ttest_ind(a, b, equal_var=False)
    t = float(result.statistic)
    expected_t = -3 / math.sqrt(2.5)  # Welch, met de hand uitgerekend
    return {
        "ok": abs(t - expected_t) < 1e-9,
        "t": t,
        "df": float(result.df),
        "p": float(result.pvalue),
    }


@register("versions")
def versions(args: dict) -> dict:
    import numpy
    import pandas
    import scipy
    import statsmodels

    from . import __version__

    return {
        "python": platform.python_version(),
        "numpy": numpy.__version__,
        "scipy": scipy.__version__,
        "pandas": pandas.__version__,
        "statsmodels": statsmodels.__version__,
        "engine": __version__,
    }
