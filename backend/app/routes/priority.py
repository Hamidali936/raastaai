from fastapi import APIRouter, HTTPException

from app.schemas.priority import PriorityRequest, PriorityResponse
from app.services.priority_service import compute_priority, count_to_score

router = APIRouter(prefix="/api/priority", tags=["priority"])


@router.post("/score", response_model=PriorityResponse)
def score(body: PriorityRequest):
    count_score = body.report_count_score
    if count_score is None:
        count_score = count_to_score(body.report_count)
    try:
        return compute_priority(
            severity=body.severity,
            pedestrian_exposure=body.pedestrian_exposure,
            road_importance=body.road_importance,
            report_count_score=count_score,
            recency=body.recency,
            weights=body.weights.model_dump() if body.weights else None,
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc))
