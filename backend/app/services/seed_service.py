"""Demo users and clearly labelled SAMPLE incidents.

Sample incidents use invented demo sites near one reference point and are
flagged is_demo=true. They are NOT real reports and have no photographs.
"""
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Incident, MaintenanceLog, User
from app.security.passwords import hash_password
from app.services.report_service import register_incident
from app.utils.time import utcnow

# Reference point used only to place SAMPLE incidents (Peshawar city centre, approximate).
REF_LAT, REF_LON = 34.0151, 71.5249

# (category, description, landmark, dlat, dlon, days_ago, verification, maintenance, assigned)
SAMPLES = [
    ("D40", "Deep pothole in the left lane near the school gate.", "Demo Site 1 - near school", 0.0010, 0.0008, 2, "pending", "unassigned", None),
    ("D40", "Large pothole, same spot as another report.", "Demo Site 1 - near school", 0.00105, 0.00086, 1, "pending", "unassigned", None),
    ("D40", "Pothole on main road bridge approach, vehicles swerving.", "Demo Site 2 - main road bridge", -0.0030, 0.0040, 5, "verified", "assigned", "Roads team A"),
    ("D20", "Alligator cracking across both lanes outside the bazaar.", "Demo Site 3 - bazaar entrance", 0.0050, -0.0020, 9, "verified", "in_progress", "Roads team B"),
    ("D20", "Alligator cracks with loose gravel.", "Demo Site 4 - lane behind market", 0.0070, 0.0030, 14, "verified", "unassigned", None),
    ("D10", "Transverse crack across the street, pedestrians trip here.", "Demo Site 5 - street near mosque", -0.0050, -0.0040, 20, "verified", "resolved", "Roads team A"),
    ("D10", "Crack running across the lane.", "Demo Site 6 - residential street", -0.0080, 0.0010, 27, "pending", "unassigned", None),
    ("D00", "Long crack along the road edge.", "Demo Site 7 - ring road", 0.0100, 0.0060, 32, "verified", "unassigned", None),
    ("D00", "Longitudinal crack near the hospital entrance.", "Demo Site 8 - near hospital", 0.0020, -0.0070, 36, "pending", "unassigned", None),
    ("D40", "Pothole filled with water after rain.", "Demo Site 9 - lane near park", -0.0100, -0.0060, 41, "rejected", "unassigned", None),
    ("D40", "Pothole at junction, two-wheelers affected.", "Demo Site 10 - highway junction", 0.0120, -0.0050, 4, "verified", "assigned", "Roads team C"),
    ("D20", "Surface breaking up near bus stand.", "Demo Site 11 - bus stand", -0.0020, 0.0090, 12, "pending", "unassigned", None),
    ("D10", "Wide transverse crack at the flyover joint.", "Demo Site 12 - flyover", 0.0090, -0.0100, 17, "verified", "resolved", "Roads team B"),
    ("OTHER", "Uneven patch of road after utility digging.", "Demo Site 13 - street", -0.0060, 0.0070, 23, "pending", "unassigned", None),
]


# Sample incidents where an administrator has overridden the keyword-guessed factors
# (pedestrian_exposure, road_importance). Shows the override feature in the demo.
SAMPLE_OVERRIDES = {3: (100.0, 90.0), 11: (95.0, 85.0)}


def seed_users(db: Session) -> None:
    for name, email, password, role in (
        ("Demo Administrator", settings.demo_admin_email, settings.demo_admin_password, "admin"),
        ("Demo Citizen", settings.demo_citizen_email, settings.demo_citizen_password, "citizen"),
    ):
        if db.scalar(select(User).where(User.email == email)) is None:
            db.add(User(name=name, email=email, password_hash=hash_password(password), role=role))
    db.commit()


def seed_demo_incidents(db: Session) -> int:
    if db.scalar(select(func.count()).select_from(Incident)) > 0:
        return 0
    admin = db.scalar(select(User).where(User.role == "admin"))
    now = utcnow()
    created = 0
    for n, (cat, desc, landmark, dlat, dlon, days, ver, maint, who) in enumerate(SAMPLES, 1):
        when = now - timedelta(days=days, hours=n)
        inc = Incident(
            client_report_id=f"demo-sample-{n:04d}",
            damage_category=cat,
            description=f"[SAMPLE DATA] {desc}",
            latitude=round(REF_LAT + dlat, 6),
            longitude=round(REF_LON + dlon, 6),
            landmark=landmark,
            ai_status="not_run_sample",
            is_demo=True,
            pedestrian_exposure_override=SAMPLE_OVERRIDES.get(n, (None, None))[0],
            road_importance_override=SAMPLE_OVERRIDES.get(n, (None, None))[1],
            created_at=when,
            updated_at=when,
        )
        db.add(inc)
        db.flush()
        register_incident(db, inc, now)
        if ver != "pending":
            inc.verification_status = ver
            inc.rejection_reason = "Sample: standing water, not structural damage." if ver == "rejected" else None
            db.add(
                MaintenanceLog(
                    incident_id=inc.id, admin_id=admin.id if admin else None,
                    previous_status="verification:pending", new_status=f"verification:{ver}",
                    notes="[SAMPLE DATA]", created_at=when + timedelta(hours=3),
                )
            )
        if maint != "unassigned":
            inc.maintenance_status = maint
            inc.assigned_to = who
            if maint == "resolved":
                inc.resolved_at = when + timedelta(days=2)
            db.add(
                MaintenanceLog(
                    incident_id=inc.id, admin_id=admin.id if admin else None,
                    previous_status="maintenance:unassigned", new_status=f"maintenance:{maint}",
                    notes=f"[SAMPLE DATA] {who}", created_at=when + timedelta(hours=6),
                )
            )
        created += 1
    db.commit()
    # rejected reports leave their group's count, so refresh every score once more
    for inc in db.scalars(select(Incident)).all():
        from app.services.priority_service import recompute_priority

        recompute_priority(inc, now)
    db.commit()
    return created

