from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.utils.time import utcnow


class User(Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint("role IN ('citizen','admin')", name="ck_users_role"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="citizen")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class Incident(Base):
    __tablename__ = "incidents"
    __table_args__ = (
        CheckConstraint("verification_status IN ('pending','verified','rejected')", name="ck_inc_verif"),
        CheckConstraint(
            "maintenance_status IN ('unassigned','assigned','in_progress','resolved')", name="ck_inc_maint"
        ),
        Index("ix_incidents_coords", "latitude", "longitude"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # Stable ID generated on the phone. UNIQUE => repeated sync attempts are idempotent.
    client_report_id: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)

    damage_category: Mapped[str] = mapped_column(String(10), index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    landmark: Mapped[str | None] = mapped_column(String(200), nullable=True)
    contact_info: Mapped[str | None] = mapped_column(String(200), nullable=True)  # admin-only

    image_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    annotated_image_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ai_status: Mapped[str] = mapped_column(String(30), default="not_run")

    priority_score: Mapped[float] = mapped_column(Float, default=0.0)
    priority_level: Mapped[str] = mapped_column(String(10), default="Low", index=True)
    priority_breakdown: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON
    pedestrian_exposure_override: Mapped[float | None] = mapped_column(Float, nullable=True)
    road_importance_override: Mapped[float | None] = mapped_column(Float, nullable=True)

    verification_status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    maintenance_status: Mapped[str] = mapped_column(String(20), default="unassigned", index=True)
    assigned_to: Mapped[str | None] = mapped_column(String(120), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    detections: Mapped[list["Detection"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )
    logs: Mapped[list["MaintenanceLog"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan", order_by="MaintenanceLog.id"
    )
    membership: Mapped["ReportGroupMember | None"] = relationship(
        back_populates="incident", uselist=False, cascade="all, delete-orphan"
    )


class Detection(Base):
    __tablename__ = "detections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), index=True)
    detected_class: Mapped[str] = mapped_column(String(20))
    confidence: Mapped[float] = mapped_column(Float)
    bounding_box: Mapped[str] = mapped_column(Text)  # JSON {x1,y1,x2,y2,img_w,img_h}
    model_version: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    incident: Mapped[Incident] = relationship(back_populates="detections")


class ReportGroup(Base):
    __tablename__ = "report_groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    primary_incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    members: Mapped[list["ReportGroupMember"]] = relationship(
        back_populates="group", cascade="all, delete-orphan"
    )


class ReportGroupMember(Base):
    __tablename__ = "report_group_members"
    __table_args__ = (
        UniqueConstraint("group_id", "incident_id", name="uq_group_incident"),
        UniqueConstraint("incident_id", name="uq_member_incident"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("report_groups.id", ondelete="CASCADE"), index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), index=True)

    group: Mapped[ReportGroup] = relationship(back_populates="members")
    incident: Mapped[Incident] = relationship(back_populates="membership")


class MaintenanceLog(Base):
    __tablename__ = "maintenance_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), index=True)
    admin_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    previous_status: Mapped[str] = mapped_column(String(60))
    new_status: Mapped[str] = mapped_column(String(60))
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    incident: Mapped[Incident] = relationship(back_populates="logs")
