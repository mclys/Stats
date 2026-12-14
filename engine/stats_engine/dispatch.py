"""Eén ingang voor het scherm: naam van de functie en argumenten als JSON erin,
JSON eruit. Geeft nooit een exception door; een fout komt terug als gegevens."""

from __future__ import annotations

import json
import math
from typing import Any, Callable

_REGISTRY: dict[str, Callable[[dict], Any]] = {}


def register(name: str) -> Callable[[Callable[[dict], Any]], Callable[[dict], Any]]:
    def decorator(fn: Callable[[dict], Any]) -> Callable[[dict], Any]:
        _REGISTRY[name] = fn
        return fn

    return decorator


def _clean(value: Any) -> Any:
    """Maak een uitkomst geschikt voor JSON: NaN en oneindig worden null."""
    if isinstance(value, dict):
        return {str(k): _clean(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_clean(v) for v in value]
    if isinstance(value, bool) or value is None or isinstance(value, (str, int)):
        return value
    if isinstance(value, float):
        return value if math.isfinite(value) else None
    if hasattr(value, "tolist"):  # numpy-getal of -array
        return _clean(value.tolist())
    raise TypeError(f"Niet om te zetten naar JSON: {type(value).__name__}")


def _error(kind: str, message: str) -> str:
    return json.dumps({"ok": False, "error": {"type": kind, "message": message}})


def dispatch(fn: str, args_json: str) -> str:
    handler = _REGISTRY.get(fn)
    if handler is None:
        return _error("UnknownFunction", fn)
    try:
        args = json.loads(args_json)
    except (TypeError, ValueError) as exc:
        return _error("InvalidArguments", str(exc))
    if not isinstance(args, dict):
        return _error("InvalidArguments", "De argumenten moeten een object zijn")
    try:
        value = _clean(handler(args))
        return json.dumps({"ok": True, "value": value}, allow_nan=False)
    except Exception as exc:  # noqa: BLE001  de grens met het scherm
        return _error(type(exc).__name__, str(exc))
