import json
import logging

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Detection, Incident, MaintenanceLog, ReportGroup, ReportGroupMember, User
from app.schemas.report import ReportDetail, ReportList, ReportSummary, ReportUpdate, StatusItem
from app.security.deps import get_optional_user, require_admin
from app.services import priority_service, sync_service
from app.services.detection_service import get_detection_service
from app.services.report_service import register_incident, to_detail, to_list_item
from app.utils.constants import (
    DAMAGE_CATEGORIES,
    MAINTENANCE_STATUSES,
    PRIORITY_LEVELS,
    VERIFICATION_STATUSES,
)
from app.utils.images import save_image, validate_image
from app.utils.text import clean_text
from app.utils.time import utcnow

log = logging.getLogger("raastaai.reports")
router = APIRouter(prefix="/api/reports", tags=["reports"])


def _coord(value: str | None, lo: float, hi: float, name: str) -> float | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        num = float(value)
    except ValueError:
        raise HTTPException(422, f"{name} must be a number.")
    if not (lo <= num <= hi):
        raise HTTPException(422, f"{name} must be between {lo} and {hi}.")
    return num


def _summary(inc: Incident, created: bool, dups: list[int] | None = None) -> dict:
    return {
        "id": inc.id,
        "client_report_id": inc.client_report_id,
        "created": created,
        "verification_status": inc.verification_status,
        "maintenance_status": inc.maintenance_status,
        "priority_score": inc.priority_score,
        "priority_level": inc.priority_level,
        "ai_status": inc.ai_status,
        "potential_duplicate_of": dups or [],
    }


@router.post("", response_model=ReportSummary, status_code=201)
def create_report(
    response: Response,
    image: UploadFile = File(...),
    client_report_id: str = Form(...),
    damage_category: str = Form(...),
    description: str = Form(""),
    latitude: str | None = Form(None),
    longitude: str | None = Form(None),
    landmark: str | None = Form(None),
    contact_info: str | None = Form(None),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    """Create a citizen report. Safe to call repeatedly with the same client_report_id."""
    if not sync_service.CLIENT_ID_RE.match(client_report_id):
        raise HTTPException(422, "client_report_id must be 8-64 characters: letters, digits, - or _.")

    existing = sync_service.get_by_client_id(db, client_report_id)
    if existing:  # idempotent retry: do NOT create a second incident
        response.status_code = 200
        return _summary(existing, created=False)

    category = damage_category.strip().upper()
    if category not in DAMAGE_CATEGORIES:
        raise HTTPException(422, f"damage_category must be one of {list(DAMAGE_CATEGORIES)}.")
    lat = _coord(latitude, -90, 90, "latitude")
    lon = _coord(longitude, -180, 180, "longitude")
    if (lat is None) != (lon is None):
        raise HTTPException(422, "Provide both latitude and longitude, or neither.")
    landmark_clean = clean_text(landmark, 200) or None
    if lat is None and not landmark_clean:
        raise HTTPException(422, "Provide GPS coordinates or a nearby landmark.")

    validated = validate_image(image)
    image_path = save_image(validated.image, "reports")
    annotated_path = None
    saved = [image_path]

    detections: list[Detection] = []
    ai_status = "not_run"
    service = get_detection_service()
    mode = service.mode()
    if mode == "model":
        try:
            out = service.detect(validated.image)
            ai_status = "model_detected" if out.detections else "model_no_damage"
            for d in out.detections:
                detections.append(
                    Detection(
                        detected_class=d.detected_class,
                        confidence=d.confidence or 0.0,
                        bounding_box=json.dumps({**d.box, "img_w": out.width, "img_h": out.height}),
                        model_version=out.model_version,
                    )
                )
            if out.annotated is not None and out.detections:
                annotated_path = save_image(out.annotated, "annotated")
                saved.append(annotated_path)
        except Exception:
            log.exception("AI analysis failed for report %s", client_report_id)
            ai_status = "failed"
    elif mode == "demo":
        ai_status = "skipped_demo_mode"  # no mock predictions are stored for real reports

    incident = Incident(
        client_report_id=client_report_id,
        user_id=user.id if user else None,
        damage_category=category,
        description=clean_text(description, 1000),
        latitude=lat,
        longitude=lon,
        landmark=landmark_clean,
        contact_info=clean_text(contact_info, 200) or None,
        image_path=image_path,
        annotated_image_path=annotated_path,
        ai_status=ai_status,
        is_demo=False,
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    incident.detections = detections
    try:
        db.add(incident)
        db.flush()
        dups = register_incident(db, incident)
        db.commit()
    except IntegrityError:  # two syncs raced; the other one won
        db.rollback()
        existing = sync_service.get_by_client_id(db, client_report_id)
        if existing:
            response.status_code = 200
            return _summary(existing, created=False)
        raise
    db.refresh(incident)
    return _summary(incident, created=True, dups=dups)


@router.get("/status", response_model=list[StatusItem])
def report_status(ids: str = Query(..., description="Comma-separated client_report_ids"), db: Session = Depends(get_db)):
    """Lets a phone check the status of its own reports (IDs are random and unguessable)."""
    rows = sync_service.statuses_for(db, [i.strip() for i in ids.split(",")])
    return [
        {
            "client_report_id": r.client_report_id,
            "id": r.id,
            "verification_status": r.verification_status,
            "maintenance_status": r.maintenance_status,
            "priority_score": r.priority_score,
            "priority_level": r.priority_level,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.get("", response_model=ReportList)
def list_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    verification_status: str | None = None,
    maintenance_status: str | None = None,
    damage_category: str | None = None,
    priority_level: str | None = None,
    is_demo: bool | None = None,
    q: str | None = Query(None, max_length=100),
    sort: str = Query("date", pattern="^(date|priority)$"),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    stmt = select(Incident)
    if verification_status:
        if verification_status not in VERIFICATION_STATUSES:
            raise HTTPException(422, "Invalid verification_status.")
        stmt = stmt.where(Incident.verification_status == verification_status)
    if maintenance_status:
        if maintenance_status not in MAINTENANCE_STATUSES:
            raise HTTPException(422, "Invalid maintenance_status.")
        stmt = stmt.where(Incident.maintenance_status == maintenance_status)
    if damage_category:
        stmt = stmt.where(Incident.damage_category == damage_category.upper())
    if priority_level:
        if priority_level not in PRIORITY_LEVELS:
            raise HTTPException(422, "Invalid priority_level.")
        stmt = stmt.where(Incident.priority_level == priority_level)
    if is_demo is not None:
        stmt = stmt.where(Incident.is_demo == is_demo)
    if q:
        like = f"%{q.strip()}%"
        conds = [Incident.landmark.ilike(like), Incident.description.ilike(like)]
        if q.strip().isdigit():
            conds.append(Incident.id == int(q.strip()))
        stmt = stmt.where(or_(*conds))

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    order = (Incident.priority_score.desc(), Incident.id.desc()) if sort == "priority" else (Incident.created_at.desc(), Incident.id.desc())
    rows = db.scalars(
        stmt.options(selectinload(Incident.membership).selectinload(ReportGroupMember.group).selectinload(ReportGroup.members))
        .order_by(*order)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {"items": [to_list_item(r) for r in rows], "total": total, "page": page, "page_size": page_size}


@router.get("/{incident_id}", response_model=ReportDetail)
def get_report(incident_id: int, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    inc = db.get(Incident, incident_id)
    if not inc:
        raise HTTPException(404, "Incident not found.")
    return to_detail(inc)


def _log(db: Session, inc: Incident, admin: User, prev: str, new: str, notes: str | None):
    db.add(MaintenanceLog(incident_id=inc.id, admin_id=admin.id, previous_status=prev, new_status=new, notes=notes))


@router.patch("/{incident_id}", response_model=ReportDetail)
def update_report(
    incident_id: int,
    body: ReportUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    inc = db.get(Incident, incident_id)
    if not inc:
        raise HTTPException(404, "Incident not found.")
    sent = body.model_fields_set
    notes = clean_text(body.notes, 1000) or None
    recompute = False

    new_ver = body.verification_status
    new_maint = body.maintenance_status
    effective_ver = new_ver or inc.verification_status

    if new_ver == "rejected":
        reason = clean_text(body.rejection_reason, 500)
        if not reason:
            raise HTTPException(422, "A rejection reason is required.")
        if (new_maint or inc.maintenance_status) != "unassigned":
            raise HTTPException(409, "Reset maintenance to 'unassigned' before rejecting this report.")
    if new_maint and new_maint != inc.maintenance_status and new_maint != "unassigned" and effective_ver != "verified":
        raise HTTPException(409, "Only verified incidents can be assigned to maintenance.")

    if new_ver and new_ver != inc.verification_status:
        _log(db, inc, admin, f"verification:{inc.verification_status}", f"verification:{new_ver}",
             clean_text(body.rejection_reason, 500) if new_ver == "rejected" else notes)
        inc.verification_status = new_ver
        inc.rejection_reason = clean_text(body.rejection_reason, 500) if new_ver == "rejected" else None
        recompute = True  # a rejected report no longer counts toward its group

    if new_maint and new_maint != inc.maintenance_status:
        _log(db, inc, admin, f"maintenance:{inc.maintenance_status}", f"maintenance:{new_maint}", notes)
        inc.maintenance_status = new_maint
        inc.resolved_at = utcnow() if new_maint == "resolved" else None

    if "assigned_to" in sent:
        assignee = clean_text(body.assigned_to, 120) or None
        if assignee != inc.assigned_to:
            _log(db, inc, admin, f"assigned_to:{inc.assigned_to or '-'}", f"assigned_to:{assignee or '-'}", notes)
            inc.assigned_to = assignee

    for field, attr in (("pedestrian_exposure", "pedestrian_exposure_override"), ("road_importance", "road_importance_override")):
        if field in sent and getattr(body, field) != getattr(inc, attr):
            _log(db, inc, admin, f"{field}:{getattr(inc, attr)}", f"{field}:{getattr(body, field)}",
                 notes or "Admin override of priority factor")
            setattr(inc, attr, getattr(body, field))
            recompute = True

    if notes and not any(k in sent for k in ("verification_status", "maintenance_status", "assigned_to", "pedestrian_exposure", "road_importance")):
        _log(db, inc, admin, "note", "note", notes)

    inc.updated_at = utcnow()
    db.flush()
    if recompute:
        members = [m.incident for m in inc.membership.group.members] if inc.membership else [inc]
        for m in members:
            priority_service.recompute_priority(m)
    db.commit()
    db.refresh(inc)
    return to_detail(inc)
