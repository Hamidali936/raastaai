from pydantic import BaseModel, Field, model_validator


class PriorityWeights(BaseModel):
    severity: float = Field(ge=0)
    pedestrian_exposure: float = Field(ge=0)
    road_importance: float = Field(ge=0)
    report_count: float = Field(ge=0)
    recency: float = Field(ge=0)


class PriorityRequest(BaseModel):
    severity: float = Field(ge=0, le=100)
    pedestrian_exposure: float = Field(ge=0, le=100)
    road_importance: float = Field(ge=0, le=100)
    recency: float = Field(ge=0, le=100)
    report_count_score: float | None = Field(default=None, ge=0, le=100)
    report_count: int | None = Field(default=None, ge=1, le=1000)
    weights: PriorityWeights | None = None

    @model_validator(mode="after")
    def _need_count(self):
        if self.report_count_score is None and self.report_count is None:
            raise ValueError("Provide report_count_score (0-100) or report_count (integer).")
        return self


class Contribution(BaseModel):
    factor: str
    label: str
    value: float
    weight: float
    points: float
    explanation: str


class PriorityResponse(BaseModel):
    score: float
    level: str
    contributions: list[Contribution]
    weights_used: dict[str, float]
    disclaimer: str
