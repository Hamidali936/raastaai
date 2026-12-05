"""Explainable, configurable maintenance-priority score (0-100).

This is NOT a statistically validated accident probability. Every number that
feeds the score is stored with the incident so a human can see why it is high or low.
"""
import json
from datetime import datetime

from app.config import settings
from app.utils.constants import CATEGORY_BASE_SEVERITY, DISCLAIMER
from app.utils.time import utcnow

FACTORS = ("severity", "pedestrian_exposure", "road_importance", "report_count", "recency")
LABELS = {
    "severity": "Damage severity",
    "pedestrian_exposure": "Pedestrian exposure",
    "road_importance": "Road importance",
    "report_count": "Independent report count",
    "recency": "Recency",
}

HIGH_FOOT_TRAFFIC = (
    "school", "hospital", "clinic", "market", "bazaar", "bazar", "mosque", "masjid",
    "university", "college", "bus stand", "bus stop", "station", "crossing", "zebra",
    "footpath", "sidewalk", "park", "chowk", "mall",
)
IMPORTANT_ROAD = (
    "highway", "motorway", "gt road", "g.t. road", "main road", "main boulevard",
    "bridge", "flyover", "underpass", "bypass", "ring road", "expressway", "junction",
)
MINOR_ROAD = ("street", "lane", "gali", "alley", "cul-de-sac")


def default_weights() -> dict[str, float]:
    return {
        "severity": settings.weight_severity,
        "pedestrian_exposure": settings.weight_pedestrian,
        "road_importance": settings.weight_road_importance,
        "report_count": settings.weight_report_count,
        "recency": settings.weight_recency,
    }


def normalise_weights(weights: dict[str, float]) -> dict[str, float]:
    total = sum(weights.get(f, 0.0) for f in FACTORS)
    if total <= 0:
        raise ValueError("Priority weights must sum to more than zero.")
    return {f: weights.get(f, 0.0) / total for f in FACTORS}


def level_for(score: float) -> str:
    if score >= 80:
        return "Critical"
    if score >= 60:
        return "High"
    if score >= 40:
        return "Medium"
    return "Low"


def count_to_score(n: int) -> float:
    """1 report -> 20, 2 -> 40, 3 -> 60 ... 5 or more -> 100."""
    return float(min(100, 20 + 20 * (max(n, 1) - 1)))


def recency_score(latest: datetime, now: datetime | None = None) -> float:
    """100 for a brand-new report, falling linearly to 0 after the horizon."""
    now = now or utcnow()
    days = max((now - latest).total_seconds() / 86400.0, 0.0)
    return round(max(0.0, 100.0 * (1.0 - days / settings.recency_horizon_days)), 1)


def estimate_pedestrian(text: str) -> tuple[float, str]:
    t = text.lower()
    hits = [k for k in HIGH_FOOT_TRAFFIC if k in t]
    if hits:
        return 85.0, f"keyword heuristic: '{hits[0]}' suggests high foot traffic"
    return 50.0, "default (no landmark keyword found) - admin can override"


def estimate_road(text: str) -> tuple[float, str]:
    t = text.lower()
    hits = [k for k in IMPORTANT_ROAD if k in t]
    if hits:
        return 80.0, f"keyword heuristic: '{hits[0]}' suggests an important road"
    hits = [k for k in MINOR_ROAD if k in t]
    if hits:
        return 35.0, f"keyword heuristic: '{hits[0]}' suggests a minor road"
    return 50.0, "default (no road keyword found) - admin can override"


def compute_priority(
    severity: float,
    pedestrian_exposure: float,
    road_importance: float,
    report_count_score: float,
    recency: float,
    weights: dict[str, float] | None = None,
    notes: dict[str, str] | None = None,
) -> dict:
    w = normalise_weights(weights or default_weights())
    values = {
        "severity": severity,
        "pedestrian_exposure": pedestrian_exposure,
        "road_importance": road_importance,
        "report_count": report_count_score,
        "recency": recency,
    }
    notes = notes or {}
    contributions = []
    total = 0.0
    for f in FACTORS:
        points = values[f] * w[f]
        total += points
        contributions.append(
            {
                "factor": f,
                "label": LABELS[f],
                "value": round(values[f], 1),
                "weight": round(w[f], 4),
                "points": round(points, 2),
                "explanation": (
                    f"{LABELS[f]} {values[f]:.0f}/100 x weight {w[f] * 100:.0f}% = {points:.1f} points"
                    + (f" ({notes[f]})" if f in notes else "")
                ),
            }
        )
    score = round(min(100.0, max(0.0, total)), 1)
    return {
        "score": score,
        "level": level_for(score),
        "contributions": contributions,
        "weights_used": {f: round(w[f], 4) for f in FACTORS},
        "disclaimer": DISCLAIMER,
    }


# ---------- incident-specific helpers ----------


def severity_for(incident) -> tuple[float, str]:
    """Severity from real AI detections if present, otherwise from the chosen category."""
    best, best_note = None, ""
    for d in incident.detections:
        base = CATEGORY_BASE_SEVERITY.get(d.detected_class, 40.0)
        try:
            box = json.loads(d.bounding_box)
            area = max(box["x2"] - box["x1"], 0) * max(box["y2"] - box["y1"], 0)
            ratio = area / max(box["img_w"] * box["img_h"], 1)
        except Exception:
            ratio = 0.0
        bonus = min(15.0, ratio * 100.0)  # a box covering 15% of the photo adds 15 points
        sev = min(100.0, base + bonus)
        if best is None or sev > best:
            best = sev
            best_note = f"AI detection {d.detected_class}: base {base:.0f} + size bonus {bonus:.0f}"
    if best is not None:
        return best, best_note
    base = CATEGORY_BASE_SEVERITY.get(incident.damage_category, 40.0)
    return base, f"from reported category {incident.damage_category}: base {base:.0f}"


def _group_incidents(incident) -> list:
    if incident.membership is None:
        return [incident]
    members = [m.incident for m in incident.membership.group.members]
    active = [i for i in members if i.verification_status != "rejected"]
    return active or [incident]


def recompute_priority(incident, now: datetime | None = None) -> None:
    """Recalculate and store score, level and breakdown on the incident."""
    now = now or utcnow()
    members = _group_incidents(incident)
    n = len(members)
    latest = max(m.created_at for m in members)

    sev, sev_note = severity_for(incident)
    text = f"{incident.landmark or ''} {incident.description or ''}"
    if incident.pedestrian_exposure_override is not None:
        ped, ped_note = incident.pedestrian_exposure_override, "admin override"
    else:
        ped, ped_note = estimate_pedestrian(text)
    if incident.road_importance_override is not None:
        road, road_note = incident.road_importance_override, "admin override"
    else:
        road, road_note = estimate_road(text)

    result = compute_priority(
        severity=sev,
        pedestrian_exposure=ped,
        road_importance=road,
        report_count_score=count_to_score(n),
        recency=recency_score(latest, now),
        notes={
            "severity": sev_note,
            "pedestrian_exposure": ped_note,
            "road_importance": road_note,
            "report_count": f"{n} independent report(s) in this location group",
            "recency": f"newest report in group is {max((now - latest).days, 0)} day(s) old",
        },
    )
    incident.priority_score = result["score"]
    incident.priority_level = result["level"]
    incident.priority_breakdown = json.dumps(result)

