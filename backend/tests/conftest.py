import io
import os
import tempfile

# Settings must be configured BEFORE the app is imported.
_TMP = tempfile.mkdtemp(prefix="raastaai-test-")
os.environ["DATABASE_URL"] = f"sqlite:///{_TMP}/test.db"
os.environ["UPLOAD_DIR"] = f"{_TMP}/uploads"
os.environ["WEIGHTS_PATH"] = f"{_TMP}/weights/best.pt"  # intentionally absent => demo mode
os.environ["METRICS_PATH"] = f"{_TMP}/weights/metrics.json"
os.environ["SEED_DEMO_DATA"] = "false"
os.environ["DEMO_MODE"] = "true"

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.database import Base, engine
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    with TestClient(app) as c:  # lifespan creates tables + demo users
        yield c


def make_image(fmt="JPEG", size=(320, 240), color=(90, 90, 90)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format=fmt)
    return buf.getvalue()


@pytest.fixture()
def jpeg():
    return make_image()


def login(client, email="admin@raastaai.demo", password="Admin@12345"):
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def admin(client):
    return login(client)


def post_report(client, jpeg, cid="client-report-0001", **over):
    data = {
        "client_report_id": cid,
        "damage_category": "D40",
        "description": "Big pothole",
        "latitude": "34.0151",
        "longitude": "71.5249",
        "landmark": "Near the school",
    }
    data.update(over)
    data = {k: v for k, v in data.items() if v is not None}
    return client.post("/api/reports", data=data, files={"image": ("road.jpg", jpeg, "image/jpeg")})
