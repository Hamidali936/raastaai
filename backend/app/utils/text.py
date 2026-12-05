import re
from difflib import SequenceMatcher

_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean_text(value: str | None, max_len: int) -> str:
    """Remove control characters, trim, and cap length. (React escapes on output.)"""
    if not value:
        return ""
    value = _CONTROL.sub("", value).strip()
    return value[:max_len]


def similarity(a: str, b: str) -> float:
    a, b = (a or "").lower().strip(), (b or "").lower().strip()
    if not a or not b:
        return 0.0
    return round(SequenceMatcher(None, a, b).ratio(), 3)
