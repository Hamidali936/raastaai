import io
import re
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps

from app.config import settings

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png"}
ALLOWED_EXTENSIONS = (".jpg", ".jpeg", ".png")
ALLOWED_FORMATS = {"JPEG", "PNG"}
MAX_PIXELS = 40_000_000
MAX_STORED_SIDE = 2048
SAFE_NAME = re.compile(r"^[a-f0-9]{32}\.jpg$")
KINDS = ("reports", "annotated")

Image.MAX_IMAGE_PIXELS = MAX_PIXELS


@dataclass
class ValidatedImage:
    image: Image.Image  # RGB, EXIF-rotated, EXIF/GPS data dropped
    original_format: str


def validate_image(upload: UploadFile) -> ValidatedImage:
    """Validate type, size and content. Raises HTTPException on any problem."""
    max_bytes = settings.max_upload_bytes
    data = upload.file.read(max_bytes + 1)

    if len(data) == 0:
        raise HTTPException(400, "The uploaded file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(413, f"Image is too large. Maximum size is {settings.max_upload_mb} MB.")

    ctype = (upload.content_type or "").lower()
    name = (upload.filename or "").lower()
    if ctype not in ALLOWED_CONTENT_TYPES or not name.endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(415, "Only JPG, JPEG and PNG images are accepted.")

    try:
        probe = Image.open(io.BytesIO(data))
        probe.verify()  # detects truncated / corrupt files
        img = Image.open(io.BytesIO(data))
        fmt = (img.format or "").upper()
        if fmt not in ALLOWED_FORMATS:
            raise HTTPException(415, "Only JPG, JPEG and PNG images are accepted.")
        if img.width * img.height > MAX_PIXELS:
            raise HTTPException(413, "Image resolution is too large.")
        img.load()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "The file is not a valid image.")

    img = ImageOps.exif_transpose(img)
    # Re-creating the image drops EXIF metadata (including embedded GPS) for privacy.
    clean = Image.new("RGB", img.size)
    clean.paste(img.convert("RGB"))
    return ValidatedImage(image=clean, original_format=fmt)


def save_image(img: Image.Image, kind: str, max_side: int = MAX_STORED_SIDE) -> str:
    """Save as JPEG with a random server-generated name. Returns 'kind/filename'."""
    if kind not in KINDS:
        raise ValueError("invalid image kind")
    out = img
    if max(out.size) > max_side:
        out = out.copy()
        out.thumbnail((max_side, max_side))
    folder = settings.upload_path / kind
    folder.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.jpg"
    out.save(folder / filename, format="JPEG", quality=88, optimize=True)
    return f"{kind}/{filename}"


def resolve_image_path(kind: str, filename: str) -> Path | None:
    """Return a safe path inside the upload folder, or None."""
    if kind not in KINDS or not SAFE_NAME.match(filename):
        return None
    base = (settings.upload_path / kind).resolve()
    path = (base / filename).resolve()
    if base not in path.parents or not path.is_file():
        return None
    return path


def image_url(relative_path: str | None) -> str | None:
    return f"/api/images/{relative_path}" if relative_path else None
