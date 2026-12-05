from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MaintenanceLog, User
from app.schemas.report import LogList
from app.security.deps import require_admin

router = APIRouter(prefix="/api/maintenance", tags=["maintenance"])


@router.get("/logs", response_model=LogList)
def maintenance_logs(
    incident_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    stmt = select(MaintenanceLog)
    if incident_id is not None:
        stmt = stmt.where(MaintenanceLog.incident_id == incident_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(MaintenanceLog.created_at.desc(), MaintenanceLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    names = {u.id: u.name for u in db.scalars(select(User)).all()}
    return {
        "items": [
            {
                "id": r.id,
                "incident_id": r.incident_id,
                "admin_id": r.admin_id,
                "admin_name": names.get(r.admin_id),
                "previous_status": r.previous_status,
                "new_status": r.new_status,
                "notes": r.notes,
                "created_at": r.created_at,
            }
            for r in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
