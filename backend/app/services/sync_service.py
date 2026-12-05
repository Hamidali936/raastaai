"""Helpers for offline-first synchronisation (idempotency by client_report_id)."""
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Incident

CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")


def get_by_client_id(db: Session, client_report_id: str) -> Incident | None:
    return db.scalar(select(Incident).where(Incident.client_report_id == client_report_id))


def statuses_for(db: Session, client_ids: list[str]) -> list[Incident]:
    ids = [c for c in client_ids if CLIENT_ID_RE.match(c)][:100]
    if not ids:
        return []
    return list(db.scalars(select(Incident).where(Incident.client_report_id.in_(ids))).all())
