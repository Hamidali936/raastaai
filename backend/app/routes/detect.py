from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas.detect import DetectResponse
from app.services.detection_service import DetectionUnavailable, get_detection_service
from app.utils.constants import DISCLAIMER
from app.utils.images import image_url, save_image, validate_image

router = APIRouter(prefix="/api", tags=["detection"])


@router.post("/detect", response_model=DetectResponse)
def detect(image: UploadFile = File(...)):
    """Run road-damage detection on one image (JPG/PNG)."""
    validated = validate_image(image)
    try:
        out = get_detection_service().detect(validated.image)
    except DetectionUnavailable as exc:
        raise HTTPException(503, str(exc))
    annotated_path = save_image(out.annotated, "annotated") if out.annotated is not None else None
    return DetectResponse(
        mode=out.mode,
        is_real_prediction=out.is_real_prediction,
        model_version=out.model_version,
        message=out.message,
        image={"width": out.width, "height": out.height},
        detections=[
            {"detected_class": d.detected_class, "label": d.label, "confidence": d.confidence, "bounding_box": d.box}
            for d in out.detections
        ],
        annotated_image_url=image_url(annotated_path),
        disclaimer=DISCLAIMER,
    )
