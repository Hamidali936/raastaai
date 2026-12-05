from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.utils.images import resolve_image_path

router = APIRouter(prefix="/api", tags=["images"])


@router.get("/images/{kind}/{filename}")
def get_image(kind: str, filename: str):
    """Serve stored images by unguessable server-generated names only."""
    path = resolve_image_path(kind, filename)
    if path is None:
        raise HTTPException(404, "Image not found.")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=3600"})
