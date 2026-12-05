from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Incident, User
from app.security.deps import require_admin
from app.utils.constants import DAMAGE_CATEGORIES, PRIORITY_LEVELS
from app.utils.time import utcnow

router = APIRouter(prefix="/api", tags=["analytics"])


@router.get("/analytics")
def analytics(include_demo: bool = True, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    base = select(Incident)
    if not include_demo:
        base = base.where(Incident.is_demo.is_(False))
    sub = base.subquery()

    def count(*conds):
        stmt = select(func.count()).select_from(sub)
        for c in conds:
            stmt = stmt.where(c)
        return db.scalar(stmt) or 0

    total = count()
    summary = {
        "total_reports": total,
        "pending_reports": count(sub.c.verification_status == "pending"),
        "verified_incidents": count(sub.c.verification_status == "verified"),
        "critical_hazards": count(
            sub.c.priority_level == "Critical",
            sub.c.verification_status != "rejected",
            sub.c.maintenance_status != "resolved",
        ),
        "resolved_incidents": count(sub.c.maintenance_status == "resolved"),
        "rejected_reports": count(sub.c.verification_status == "rejected"),
        "sample_data_reports": db.scalar(select(func.count()).select_from(Incident).where(Incident.is_demo.is_(True))) or 0,
    }

    by_category = [
        {"category": code, "label": label, "count": count(sub.c.damage_category == code)}
        for code, label in DAMAGE_CATEGORIES.items()
    ]
    by_priority = [{"level": lvl, "count": count(sub.c.priority_level == lvl)} for lvl in PRIORITY_LEVELS]

    now = utcnow()
    weekly = []
    for k in range(7, -1, -1):
        start, end = now - timedelta(days=7 * (k + 1)), now - timedelta(days=7 * k)
        weekly.append(
            {
                "week_start": start.strftime("%d %b"),
                "count": count(sub.c.created_at >= start, sub.c.created_at < end),
            }
        )

    status_distribution = [
        {"status": "Pending review", "count": count(sub.c.verification_status == "pending")},
        {"status": "Verified (not yet assigned)", "count": count(sub.c.verification_status == "verified", sub.c.maintenance_status == "unassigned")},
        {"status": "In maintenance", "count": count(sub.c.maintenance_status.in_(("assigned", "in_progress")))},
        {"status": "Resolved", "count": count(sub.c.maintenance_status == "resolved")},
        {"status": "Rejected", "count": count(sub.c.verification_status == "rejected")},
    ]
    return {
        "summary": summary,
        "by_category": by_category,
        "by_priority": by_priority,
        "weekly_trend": weekly,
        "status_distribution": status_distribution,
        "includes_sample_data": include_demo and summary["sample_data_reports"] > 0,
    }
