from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Incident
from app.schemas.report import MapItem
from app.utils.constants import DAMAGE_CATEGORIES

router = APIRouter(prefix="/api/hazards", tags=["map"])


@router.get("/map", response_model=list[MapItem])
def hazards_map(
    damage_category: str | None = None,
    priority_level: str | None = None,
    include_resolved: bool = True,
    db: Session = Depends(get_db),
):
    """Map-ready data. Rejected reports are hidden. No photos or contact details are exposed."""
    stmt = select(Incident).where(
        Incident.latitude.is_not(None),
        Incident.longitude.is_not(None),
        Incident.verification_status != "rejected",
    )
    if damage_category:
        stmt = stmt.where(Incident.damage_category == damage_category.upper())
    if priority_level:
        stmt = stmt.where(Incident.priority_level == priority_level)
    if not include_resolved:
        stmt = stmt.where(Incident.maintenance_status != "resolved")
    rows = db.scalars(stmt.order_by(Incident.priority_score.desc()).limit(2000)).all()
    return [
        {
            "id": r.id,
            "damage_category": r.damage_category,
            "category_label": DAMAGE_CATEGORIES.get(r.damage_category, r.damage_category),
            "latitude": r.latitude,
            "longitude": r.longitude,
            "landmark": r.landmark,
            "description": (r.description or "")[:200],
            "priority_score": r.priority_score,
            "priority_level": r.priority_level,
            "verification_status": r.verification_status,
            "maintenance_status": r.maintenance_status,
            "is_demo": r.is_demo,
            "created_at": r.created_at,
        }
        for r in rows
    ]
