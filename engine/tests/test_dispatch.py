import json

from stats_engine.dispatch import dispatch, register


def test_unknown_function_returns_error_not_exception():
    out = json.loads(dispatch("bestaat_niet", "{}"))
    assert out == {
        "ok": False,
        "error": {"type": "UnknownFunction", "message": "bestaat_niet"},
    }


def test_exception_in_function_is_reported():
    @register("_boom")
    def _boom(args):
        raise ValueError("kapot")

    out = json.loads(dispatch("_boom", "{}"))
    assert out["ok"] is False
    assert out["error"] == {"type": "ValueError", "message": "kapot"}


def test_invalid_json_is_reported():
    out = json.loads(dispatch("selftest", "{niet json"))
    assert out["ok"] is False
    assert out["error"]["type"] == "InvalidArguments"


def test_nan_becomes_null():
    @register("_nan")
    def _nan(args):
        return {"x": float("nan"), "y": float("inf")}

    assert json.loads(dispatch("_nan", "{}"))["value"] == {"x": None, "y": None}
