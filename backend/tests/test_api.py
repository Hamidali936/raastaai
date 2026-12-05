from sqlalchemy import func, select

from app.database import SessionLocal
from app.models import Incident, MaintenanceLog
from tests.conftest import login, make_image, post_report


# 1-3: backend starts, tables exist
def test_health_and_tables(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok" and body["detection_mode"] == "demo"
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Incident)) == 0


# 4-5: uploads accepted / invalid rejected
def test_upload_validation(client, jpeg):
    assert post_report(client, jpeg).status_code == 201
    png = make_image("PNG")
    r = client.post(
        "/api/reports",
        data={"client_report_id": "client-png-0001", "damage_category": "D10", "landmark": "x"},
        files={"image": ("a.png", png, "image/png")},
    )
    assert r.status_code == 201
    bad = client.post(
        "/api/reports",
        data={"client_report_id": "client-bad-0001", "damage_category": "D10", "landmark": "x"},
        files={"image": ("evil.txt", b"not an image", "text/plain")},
    )
    assert bad.status_code == 415
    fake = client.post(
        "/api/reports",
        data={"client_report_id": "client-fake-0001", "damage_category": "D10", "landmark": "x"},
        files={"image": ("fake.jpg", b"definitely not a jpeg", "image/jpeg")},
    )
    assert fake.status_code == 400
    empty = client.post(
        "/api/reports",
        data={"client_report_id": "client-empty-001", "damage_category": "D10", "landmark": "x"},
        files={"image": ("e.jpg", b"", "image/jpeg")},
    )
    assert empty.status_code == 400


def test_too_large_rejected(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "max_upload_mb", 0)  # everything is too large
    r = post_report(client, make_image(), cid="client-large-001")
    assert r.status_code == 413


# 6: detection returns valid structured, honestly labelled output
def test_detect_demo_mode(client, jpeg):
    r = client.post("/api/detect", files={"image": ("r.jpg", jpeg, "image/jpeg")})
    assert r.status_code == 200
    b = r.json()
    assert b["mode"] == "demo" and b["is_real_prediction"] is False
    assert b["detections"] and all(d["confidence"] is None for d in b["detections"])
    assert set(b["detections"][0]["bounding_box"]) == {"x1", "y1", "x2", "y2"}
    img = client.get(b["annotated_image_url"])
    assert img.status_code == 200 and img.headers["content-type"] == "image/jpeg"


def test_detect_rejects_bad_file(client):
    r = client.post("/api/detect", files={"image": ("x.gif", b"GIF89a", "image/gif")})
    assert r.status_code == 415


# 7: reports saved correctly, demo mode stores NO fake detections
def test_report_saved(client, jpeg, admin):
    r = post_report(client, jpeg)
    assert r.status_code == 201
    body = r.json()
    assert body["created"] is True and body["ai_status"] == "skipped_demo_mode"
    detail = client.get(f"/api/reports/{body['id']}", headers=admin).json()
    assert detail["damage_category"] == "D40"
    assert detail["detections"] == []
    assert detail["image_url"].startswith("/api/images/reports/")
    assert client.get(detail["image_url"]).status_code == 200


def test_report_needs_location(client, jpeg):
    r = post_report(client, jpeg, latitude=None, longitude=None, landmark=None)
    assert r.status_code == 422
    r = post_report(client, jpeg, cid="client-lat-0001", longitude=None)
    assert r.status_code == 422
    r = post_report(client, jpeg, cid="client-lat-0002", latitude="999")
    assert r.status_code == 422
    ok = post_report(client, jpeg, cid="client-lat-0003", latitude=None, longitude=None, landmark="Near the old mill")
    assert ok.status_code == 201


# 10: idempotent sync
def test_duplicate_sync_creates_one_incident(client, jpeg):
    first = post_report(client, jpeg)
    second = post_report(client, jpeg)
    assert first.status_code == 201 and second.status_code == 200
    assert first.json()["id"] == second.json()["id"] and second.json()["created"] is False
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Incident)) == 1


def test_status_endpoint(client, jpeg):
    post_report(client, jpeg)
    r = client.get("/api/reports/status", params={"ids": "client-report-0001,unknown-id-00001"})
    assert r.status_code == 200 and len(r.json()) == 1
    assert r.json()[0]["verification_status"] == "pending"


# 11: priority maths
def test_priority_example_from_brief(client):
    r = client.post(
        "/api/priority/score",
        json={"severity": 90, "pedestrian_exposure": 80, "road_importance": 70, "report_count_score": 60, "recency": 100},
    )
    assert r.status_code == 200
    b = r.json()
    assert b["score"] == 81.5 and b["level"] == "Critical"
    assert len(b["contributions"]) == 5
    assert round(sum(c["points"] for c in b["contributions"]), 1) == 81.5


def test_priority_levels_and_custom_weights(client):
    base = {"severity": 0, "pedestrian_exposure": 0, "road_importance": 0, "recency": 0, "report_count_score": 0}
    assert client.post("/api/priority/score", json=base).json()["level"] == "Low"
    r = client.post(
        "/api/priority/score",
        json={**base, "severity": 100, "weights": {"severity": 1, "pedestrian_exposure": 0, "road_importance": 0, "report_count": 0, "recency": 0}},
    )
    assert r.json()["score"] == 100
    assert client.post("/api/priority/score", json={**base, "report_count_score": None}).status_code == 422


def test_priority_level_boundaries():
    from app.services.priority_service import level_for

    assert [level_for(s) for s in (0, 39.9, 40, 59.9, 60, 79.9, 80, 100)] == [
        "Low", "Low", "Medium", "Medium", "High", "High", "Critical", "Critical",
    ]


# duplicates
def test_duplicate_detection_links_but_keeps_reports(client, jpeg, admin):
    a = post_report(client, jpeg, cid="client-dup-00001").json()
    b = post_report(client, jpeg, cid="client-dup-00002", latitude="34.01512", longitude="71.52491").json()
    far = post_report(client, jpeg, cid="client-dup-00003", latitude="34.5", longitude="71.9").json()
    other_cat = post_report(client, jpeg, cid="client-dup-00004", damage_category="D10").json()
    assert b["potential_duplicate_of"] == [a["id"]]
    assert far["potential_duplicate_of"] == [] and other_cat["potential_duplicate_of"] == []
    detail = client.get(f"/api/reports/{b['id']}", headers=admin).json()
    assert detail["group_size"] == 2 and detail["duplicates"][0]["incident_id"] == a["id"]
    # more independent reports raise the priority of the group
    solo = client.get(f"/api/reports/{far['id']}", headers=admin).json()["priority_score"]
    assert detail["priority_score"] > solo
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Incident)) == 4  # nothing deleted
    groups = client.get("/api/groups", headers=admin).json()
    assert len(groups) == 1 and len(groups[0]["members"]) == 2
    r = client.delete(f"/api/groups/{groups[0]['group_id']}/members/{b['id']}", headers=admin)
    assert r.status_code == 200
    assert client.get("/api/groups", headers=admin).json() == []
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Incident)) == 4


# security
def test_admin_routes_require_admin(client, jpeg):
    rid = post_report(client, jpeg).json()["id"]
    assert client.get("/api/reports").status_code == 401
    assert client.get(f"/api/reports/{rid}").status_code == 401
    assert client.get("/api/analytics").status_code == 401
    assert client.patch(f"/api/reports/{rid}", json={"verification_status": "verified"}).status_code == 401
    citizen = login(client, "citizen@raastaai.demo", "Citizen@12345")
    assert client.get("/api/reports", headers=citizen).status_code == 403
    assert client.patch(f"/api/reports/{rid}", json={"verification_status": "verified"}, headers=citizen).status_code == 403
    assert client.get("/api/analytics", headers=citizen).status_code == 403


def test_login_failures_and_tampered_token(client):
    assert client.post("/api/auth/login", json={"email": "admin@raastaai.demo", "password": "wrong"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "nobody@x.com", "password": "x"}).status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer abc.def"}).status_code == 401
    token = login(client)["Authorization"].split()[1]
    body, sig = token.split(".")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {body}.{sig[:-2]}xx"}).status_code == 401


def test_contact_info_not_public(client, jpeg, admin):
    post_report(client, jpeg, contact_info="0300-0000000")
    assert "0300" not in client.get("/api/hazards/map").text
    assert "0300" not in client.get("/api/reports/status", params={"ids": "client-report-0001"}).text
    rid = client.get("/api/reports", headers=admin).json()["items"][0]["id"]
    assert client.get(f"/api/reports/{rid}", headers=admin).json()["contact_info"] == "0300-0000000"


def test_image_path_traversal_blocked(client):
    for bad in ("../../etc/passwd", "..%2f..%2fsecret.jpg", "abc.jpg", "x" * 32 + ".jpg"):
        assert client.get(f"/api/images/reports/{bad}").status_code in (404, 422)
    assert client.get("/api/images/other/" + "a" * 32 + ".jpg").status_code == 404


# 13: admin actions
def test_admin_workflow_and_logs(client, jpeg, admin):
    rid = post_report(client, jpeg).json()["id"]
    url = f"/api/reports/{rid}"
    # cannot assign maintenance before verification
    assert client.patch(url, json={"maintenance_status": "assigned"}, headers=admin).status_code == 409
    # rejecting needs a reason
    assert client.patch(url, json={"verification_status": "rejected"}, headers=admin).status_code == 422
    r = client.patch(url, json={"verification_status": "verified"}, headers=admin)
    assert r.status_code == 200 and r.json()["verification_status"] == "verified"
    r = client.patch(url, json={"maintenance_status": "assigned", "assigned_to": "Roads team A", "notes": "Crew sent"}, headers=admin)
    assert r.json()["maintenance_status"] == "assigned" and r.json()["assigned_to"] == "Roads team A"
    # cannot reject while in maintenance
    assert client.patch(url, json={"verification_status": "rejected", "rejection_reason": "x"}, headers=admin).status_code == 409
    r = client.patch(url, json={"maintenance_status": "resolved", "notes": "Patched"}, headers=admin)
    assert r.json()["maintenance_status"] == "resolved" and r.json()["resolved_at"]
    logs = client.get("/api/maintenance/logs", params={"incident_id": rid}, headers=admin).json()
    assert logs["total"] >= 4
    assert {"verification:pending", "maintenance:unassigned"} <= {l["previous_status"] for l in logs["items"]}
    assert client.patch("/api/reports/9999", json={"verification_status": "verified"}, headers=admin).status_code == 404


def test_reject_with_reason_hides_from_map(client, jpeg, admin):
    rid = post_report(client, jpeg).json()["id"]
    assert len(client.get("/api/hazards/map").json()) == 1
    r = client.patch(f"/api/reports/{rid}", json={"verification_status": "rejected", "rejection_reason": "Not a road"}, headers=admin)
    assert r.status_code == 200 and r.json()["rejection_reason"] == "Not a road"
    assert client.get("/api/hazards/map").json() == []


def test_admin_override_changes_priority(client, jpeg, admin):
    rid = post_report(client, jpeg, landmark="Quiet spot", description="pothole").json()["id"]
    before = client.get(f"/api/reports/{rid}", headers=admin).json()["priority_score"]
    r = client.patch(f"/api/reports/{rid}", json={"pedestrian_exposure": 100, "road_importance": 100}, headers=admin)
    assert r.json()["priority_score"] > before
    assert r.json()["priority_breakdown"]["contributions"][1]["value"] == 100


# 12: map data
def test_map_filters(client, jpeg):
    post_report(client, jpeg, cid="client-map-00001")
    post_report(client, jpeg, cid="client-map-00002", damage_category="D00", latitude="34.2", longitude="71.7")
    assert len(client.get("/api/hazards/map").json()) == 2
    only = client.get("/api/hazards/map", params={"damage_category": "D00"}).json()
    assert len(only) == 1 and only[0]["damage_category"] == "D00"
    item = only[0]
    assert {"latitude", "longitude", "priority_level", "verification_status", "category_label"} <= set(item)


def test_report_without_coordinates_not_on_map(client, jpeg):
    post_report(client, jpeg, latitude=None, longitude=None)
    assert client.get("/api/hazards/map").json() == []


# 14: analytics match DB
def test_analytics_match_database(client, jpeg, admin):
    ids = [post_report(client, jpeg, cid=f"client-an-{i:05d}", latitude=str(34.0 + i * 0.01)).json()["id"] for i in range(4)]
    client.patch(f"/api/reports/{ids[0]}", json={"verification_status": "verified"}, headers=admin)
    client.patch(f"/api/reports/{ids[1]}", json={"verification_status": "rejected", "rejection_reason": "dup"}, headers=admin)
    client.patch(f"/api/reports/{ids[0]}", json={"maintenance_status": "resolved"}, headers=admin)
    a = client.get("/api/analytics", headers=admin).json()
    with SessionLocal() as db:
        total = db.scalar(select(func.count()).select_from(Incident))
        pending = db.scalar(select(func.count()).select_from(Incident).where(Incident.verification_status == "pending"))
    s = a["summary"]
    assert s["total_reports"] == total == 4
    assert s["pending_reports"] == pending == 2
    assert s["verified_incidents"] == 1 and s["resolved_incidents"] == 1 and s["rejected_reports"] == 1
    assert sum(c["count"] for c in a["by_category"]) == total
    assert sum(c["count"] for c in a["by_priority"]) == total
    assert sum(c["count"] for c in a["status_distribution"]) >= total - 0
    assert len(a["weekly_trend"]) == 8 and sum(w["count"] for w in a["weekly_trend"]) == total


def test_list_filters_and_pagination(client, jpeg, admin):
    for i in range(5):
        post_report(client, jpeg, cid=f"client-ls-{i:05d}", latitude=str(34.0 + i * 0.01))
    r = client.get("/api/reports", params={"page_size": 2, "page": 2}, headers=admin).json()
    assert r["total"] == 5 and len(r["items"]) == 2
    assert client.get("/api/reports", params={"verification_status": "bogus"}, headers=admin).status_code == 422
    assert client.get("/api/reports", params={"q": "school"}, headers=admin).json()["total"] == 5


# demo seed + model metrics honesty
def test_demo_seed_is_labelled(client, admin):
    from app.services.seed_service import seed_demo_incidents

    with SessionLocal() as db:
        assert seed_demo_incidents(db) > 0
    items = client.get("/api/reports", params={"page_size": 100}, headers=admin).json()["items"]
    assert items and all(i["is_demo"] for i in items)
    assert any(i["group_size"] > 1 for i in items)  # sample duplicates were grouped
    assert client.get("/api/analytics", headers=admin).json()["includes_sample_data"] is True
    assert client.get("/api/analytics", params={"include_demo": False}, headers=admin).json()["summary"]["total_reports"] == 0


def test_model_metrics_never_fabricated(client):
    b = client.get("/api/model/metrics").json()
    assert b["metrics_available"] is False and b["metrics"] is None
    assert b["status"]["mode"] == "demo" and b["status"]["weights_found"] is False
