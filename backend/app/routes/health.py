from datetime import datetime, timezone

from fastapi import APIRouter

from app.config import settings
from app.services.detection_service import get_detection_service

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "demo_mode": settings.demo_mode,
        "detection_mode": get_detection_service().mode(),
        "server_time": datetime.now(timezone.utc).isoformat(),
    }
