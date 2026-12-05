from datetime import datetime, timezone


def utcnow() -> datetime:
    """Naive UTC datetime (SQLite stores naive values; we always mean UTC)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)
