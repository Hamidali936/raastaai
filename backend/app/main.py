import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import SessionLocal, init_db
from app.routes import analytics, auth, detect, groups, hazards, health, images, maintenance, model_info, priority, reports
from app.services import seed_service
from app.utils.constants import DISCLAIMER

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    for sub in ("reports", "annotated"):
        (settings.upload_path / sub).mkdir(parents=True, exist_ok=True)
    settings.weights_file.parent.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        if settings.seed_demo_users:
            seed_service.seed_users(db)
        if settings.seed_demo_data:
            seed_service.seed_demo_incidents(db)
    yield


app = FastAPI(
    title="RaastaAI API",
    description="AI-Powered Road Safety & Accessibility Intelligence. " + DISCLAIMER,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (health, auth, detect, images, reports, hazards, priority, analytics, maintenance, model_info, groups):
    app.include_router(r.router)


@app.get("/")
def root():
    return {"message": "RaastaAI API is running. Open /docs for the API explorer."}
