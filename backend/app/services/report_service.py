"""Shared incident logic: registration (duplicates + priority) and serialisation."""
import json
from datetime import datetime

from sqlalchemy.orm import Session

from app.models import Incident
from app.services import duplicate_service, priority_service
from app.utils.constants import DAMAGE_CATEGORIES
from app.utils.images import image_url


def register_incident(db: Session, incident: Incident, now: datetime | None = None) -> list[int]:
    """Link duplicates, then recompute priority for the whole duplicate group."""
    candidates = duplicate_service.link_duplicates(db, incident)
    members = [incident]
    if incident.membership is not None:
        members = [m.incident for m in incident.membership.group.members]
    for m in members:
        priority_service.recompute_priority(m, now)
    db.flush()
    return [c.incident.id for c in candidates]


def group_size(i: Incident) -> int:
    return len(i.membership.group.members) if i.membership else 1


def to_list_item(i: Incident) -> dict:
    return {
        "id": i.id,
        "client_report_id": i.client_report_id,
        "damage_category": i.damage_category,
        "category_label": DAMAGE_CATEGORIES.get(i.damage_category, i.damage_category),
        "landmark": i.landmark,
        "latitude": i.latitude,
        "longitude": i.longitude,
        "priority_score": i.priority_score,
        "priority_level": i.priority_level,
        "verification_status": i.verification_status,
        "maintenance_status": i.maintenance_status,
        "ai_status": i.ai_status,
        "group_id": i.membership.group_id if i.membership else None,
        "group_size": group_size(i),
        "is_demo": i.is_demo,
        "created_at": i.created_at,
    }


def to_detail(i: Incident) -> dict:
    data = to_list_item(i)
    data.update(
        {
            "description": i.description,
            "contact_info": i.contact_info,
            "image_url": image_url(i.image_path),
            "annotated_image_url": image_url(i.annotated_image_path),
            "priority_breakdown": json.loads(i.priority_breakdown) if i.priority_breakdown else None,
            "pedestrian_exposure_override": i.pedestrian_exposure_override,
            "road_importance_override": i.road_importance_override,
            "rejection_reason": i.rejection_reason,
            "assigned_to": i.assigned_to,
            "resolved_at": i.resolved_at,
            "updated_at": i.updated_at,
            "detections": [
                {
                    "detected_class": d.detected_class,
                    "label": DAMAGE_CATEGORIES.get(d.detected_class, d.detected_class),
                    "confidence": d.confidence,
                    "bounding_box": json.loads(d.bounding_box),
                    "model_version": d.model_version,
                }
                for d in i.detections
            ],
            "duplicates": duplicate_service.duplicates_of(i),
        }
    )
    return data
