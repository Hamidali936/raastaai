import json

from fastapi import APIRouter

from app.config import settings
from app.services.detection_service import get_detection_service

router = APIRouter(prefix="/api/model", tags=["model"])


@router.get("/metrics")
def model_metrics():
    """Model status plus REAL evaluation metrics, only if a metrics file exists."""
    status = get_detection_service().status()
    metrics = None
    if settings.metrics_file.is_file():
        try:
            metrics = json.loads(settings.metrics_file.read_text(encoding="utf-8"))
        except Exception:
            metrics = None
    return {
        "status": status,
        "metrics_available": metrics is not None,
        "metrics": metrics,
        "note": (
            "Metrics come from weights/metrics.json written by scripts/train_yolo.py after validation."
            if metrics
            else "No evaluation metrics available. RaastaAI does not display accuracy figures "
            "unless a real validation run has produced them."
        ),
    }
