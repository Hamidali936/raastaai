from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import UTCDateTime
from app.schemas.detect import BoundingBox


class ReportSummary(BaseModel):
    """Returned to the phone after a sync attempt."""

    id: int
    client_report_id: str
    created: bool  # False => this client_report_id was already stored (idempotent retry)
    verification_status: str
    maintenance_status: str
    priority_score: float
    priority_level: str
    ai_status: str
    potential_duplicate_of: list[int] = []


class StatusItem(BaseModel):
    client_report_id: str
    id: int
    verification_status: str
    maintenance_status: str
    priority_score: float
    priority_level: str
    created_at: UTCDateTime


class ReportListItem(BaseModel):
    id: int
    client_report_id: str
    damage_category: str
    category_label: str
    landmark: str | None
    latitude: float | None
    longitude: float | None
    priority_score: float
    priority_level: str
    verification_status: str
    maintenance_status: str
    ai_status: str
    group_id: int | None
    group_size: int
    is_demo: bool
    created_at: UTCDateTime


class ReportList(BaseModel):
    items: list[ReportListItem]
    total: int
    page: int
    page_size: int


class DetectionOut(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    detected_class: str
    label: str
    confidence: float
    bounding_box: dict
    model_version: str


class DuplicateInfo(BaseModel):
    incident_id: int
    damage_category: str
    landmark: str | None
    distance_m: float | None
    description_similarity: float
    verification_status: str
    created_at: UTCDateTime


class ReportDetail(ReportListItem):
    description: str
    contact_info: str | None
    image_url: str | None
    annotated_image_url: str | None
    priority_breakdown: dict | None
    pedestrian_exposure_override: float | None
    road_importance_override: float | None
    rejection_reason: str | None
    assigned_to: str | None
    resolved_at: UTCDateTime | None
    updated_at: UTCDateTime
    detections: list[DetectionOut]
    duplicates: list[DuplicateInfo]


class ReportUpdate(BaseModel):
    verification_status: Literal["pending", "verified", "rejected"] | None = None
    rejection_reason: str | None = Field(default=None, max_length=500)
    maintenance_status: Literal["unassigned", "assigned", "in_progress", "resolved"] | None = None
    assigned_to: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=1000)
    pedestrian_exposure: float | None = Field(default=None, ge=0, le=100)
    road_importance: float | None = Field(default=None, ge=0, le=100)


class MapItem(BaseModel):
    id: int
    damage_category: str
    category_label: str
    latitude: float
    longitude: float
    landmark: str | None
    description: str
    priority_score: float
    priority_level: str
    verification_status: str
    maintenance_status: str
    is_demo: bool
    created_at: UTCDateTime


class LogOut(BaseModel):
    id: int
    incident_id: int
    admin_id: int | None
    admin_name: str | None
    previous_status: str
    new_status: str
    notes: str | None
    created_at: UTCDateTime


class LogList(BaseModel):
    items: list[LogOut]
    total: int
    page: int
    page_size: int


__all__ = ["BoundingBox"]
