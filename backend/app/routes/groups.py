from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MaintenanceLog, ReportGroup, ReportGroupMember, User
from app.security.deps import require_admin
from app.services import priority_service
from app.utils.time import utcnow

router = APIRouter(prefix="/api/groups", tags=["duplicates"])


@router.get("")
def list_groups(db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    """Potential-duplicate groups for admin review. Reports are only linked, never merged or deleted."""
    groups = db.scalars(select(ReportGroup).order_by(ReportGroup.id.desc())).all()
    return [
        {
            "group_id": g.id,
            "primary_incident_id": g.primary_incident_id,
            "created_at": g.created_at.isoformat(timespec="seconds") + "Z",
            "members": [
                {
                    "incident_id": m.incident.id,
                    "damage_category": m.incident.damage_category,
                    "landmark": m.incident.landmark,
                    "verification_status": m.incident.verification_status,
                    "priority_score": m.incident.priority_score,
                }
                for m in g.members
            ],
        }
        for g in groups
    ]


@router.delete("/{group_id}/members/{incident_id}")
def unlink_member(
    group_id: int,
    incident_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin decides two reports are NOT duplicates: unlink only (the report is kept)."""
    member = db.scalar(
        select(ReportGroupMember).where(
            ReportGroupMember.group_id == group_id, ReportGroupMember.incident_id == incident_id
        )
    )
    if not member:
        raise HTTPException(404, "Group membership not found.")
    group = member.group
    incident = member.incident
    db.add(
        MaintenanceLog(
            incident_id=incident.id, admin_id=admin.id,
            previous_status=f"group:{group_id}", new_status="group:-",
            notes="Admin marked report as not a duplicate",
        )
    )
    db.delete(member)
    db.flush()
    db.refresh(group)
    remaining = list(group.members)
    if len(remaining) <= 1:  # a group of one is meaningless
        for m in remaining:
            db.delete(m)
        db.delete(group)
        db.flush()
        remaining_incidents = [m.incident for m in remaining]
    else:
        remaining_incidents = [m.incident for m in remaining]
        if group.primary_incident_id == incident.id:
            group.primary_incident_id = min(remaining_incidents, key=lambda i: (i.created_at, i.id)).id
    db.expire_all()
    now = utcnow()
    priority_service.recompute_priority(db.get(type(incident), incident.id), now)
    for r in remaining_incidents:
        priority_service.recompute_priority(db.get(type(incident), r.id), now)
    db.commit()
    return {"detail": "Report unlinked from duplicate group.", "incident_id": incident_id}
