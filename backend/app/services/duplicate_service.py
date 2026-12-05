"""Basic duplicate-report detection. Never deletes anything - it only links reports."""
import math
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Incident, ReportGroup, ReportGroupMember
from app.utils.geo import haversine_m
from app.utils.text import similarity


@dataclass
class Candidate:
    incident: Incident
    distance_m: float
    description_similarity: float


def find_candidates(db: Session, incident: Incident) -> list[Candidate]:
    """Same category + within DUPLICATE_RADIUS_M + within DUPLICATE_WINDOW_DAYS."""
    if incident.latitude is None or incident.longitude is None:
        return []
    radius = settings.duplicate_radius_m
    dlat = radius / 111_000.0
    dlon = radius / (111_000.0 * max(math.cos(math.radians(incident.latitude)), 0.01))

    rows = db.scalars(
        select(Incident).where(
            Incident.id != incident.id,
            Incident.damage_category == incident.damage_category,
            Incident.is_demo == incident.is_demo,
            Incident.verification_status != "rejected",
            Incident.latitude.is_not(None),
            Incident.latitude.between(incident.latitude - dlat, incident.latitude + dlat),
            Incident.longitude.between(incident.longitude - dlon, incident.longitude + dlon),
        )
    ).all()

    out = []
    for other in rows:
        days = abs((incident.created_at - other.created_at).total_seconds()) / 86400.0
        if days > settings.duplicate_window_days:
            continue
        dist = haversine_m(incident.latitude, incident.longitude, other.latitude, other.longitude)
        if dist <= radius:
            out.append(Candidate(other, round(dist, 1), similarity(incident.description, other.description)))
    return sorted(out, key=lambda c: c.distance_m)


def link_duplicates(db: Session, incident: Incident) -> list[Candidate]:
    """Put the incident into a duplicate group with nearby similar reports."""
    if incident.membership is not None:
        return []
    candidates = find_candidates(db, incident)
    if not candidates:
        return []

    group = None
    for c in candidates:
        if c.incident.membership is not None:
            g = c.incident.membership.group
            if group is None or g.id < group.id:
                group = g
    if group is None:
        oldest = min((c.incident for c in candidates), key=lambda i: (i.created_at, i.id))
        group = ReportGroup(primary_incident_id=oldest.id)
        db.add(group)
        db.flush()
        db.add(ReportGroupMember(group_id=group.id, incident_id=oldest.id))
    db.add(ReportGroupMember(group_id=group.id, incident_id=incident.id))
    db.flush()
    db.refresh(incident)
    return candidates


def duplicates_of(incident: Incident) -> list[dict]:
    """Other reports in the same group, with live distance and description similarity."""
    if incident.membership is None:
        return []
    out = []
    for m in incident.membership.group.members:
        other = m.incident
        if other.id == incident.id:
            continue
        dist = None
        if None not in (incident.latitude, incident.longitude, other.latitude, other.longitude):
            dist = round(haversine_m(incident.latitude, incident.longitude, other.latitude, other.longitude), 1)
        out.append(
            {
                "incident_id": other.id,
                "damage_category": other.damage_category,
                "landmark": other.landmark,
                "distance_m": dist,
                "description_similarity": similarity(incident.description, other.description),
                "verification_status": other.verification_status,
                "created_at": other.created_at,
            }
        )
    return out
