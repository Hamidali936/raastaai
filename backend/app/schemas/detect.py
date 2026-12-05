from pydantic import BaseModel, ConfigDict


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class DetectionItem(BaseModel):
    detected_class: str
    label: str
    confidence: float | None  # None in demo mode: there is no real confidence
    bounding_box: BoundingBox


class ImageInfo(BaseModel):
    width: int
    height: int


class DetectResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    mode: str  # "model" | "demo"
    is_real_prediction: bool
    model_version: str
    message: str
    image: ImageInfo
    detections: list[DetectionItem]
    annotated_image_url: str | None
    disclaimer: str
