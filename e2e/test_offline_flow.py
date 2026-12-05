"""End-to-end browser test of the offline-first flow (Playwright + Chromium).

Prerequisites (two terminals, see docs/TESTING.md):
  backend:   uvicorn app.main:app --port 8000         (from backend/, venv active)
  frontend:  npm run build && npm run preview          (from frontend/, serves on :4173)
Install the test tool once:
  pip install playwright && playwright install chromium
Run:
  python e2e/test_offline_flow.py
"""
import os
import sys
import time
from pathlib import Path

import requests
from playwright.sync_api import expect, sync_playwright

WEB = os.environ.get("WEB_URL", "http://127.0.0.1:4173")
API = os.environ.get("API_URL", "http://127.0.0.1:8000")
# The admin dashboard is hidden from navigation; its path is configurable.
ADMIN_PATH = os.environ.get("ADMIN_PATH", "/admins")
IMG = str(Path(__file__).resolve().parents[1] / "sample_data" / "synthetic_test_1.jpg")
LANDMARK = f"E2E landmark {int(time.time())}"


def admin_token():
    r = requests.post(f"{API}/api/auth/login", json={"email": "admin@raastaai.demo", "password": "Admin@12345"})
    r.raise_for_status()
    return r.json()["access_token"]


def count_matching():
    r = requests.get(f"{API}/api/reports", params={"q": LANDMARK, "page_size": 50}, headers={"Authorization": f"Bearer {admin_token()}"})
    r.raise_for_status()
    return r.json()["total"]


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="allow")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    print("1. Load app online and let the service worker cache it")
    page.goto(f"{WEB}/report")
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.wait_for_function("navigator.serviceWorker.controller !== null || true")
    page.reload()
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=10000)
    expect(page.get_by_role("heading", name="Report Road Damage")).to_be_visible()

    print("2. Go offline, submit a report")
    ctx.set_offline(True)
    page.evaluate("window.dispatchEvent(new Event('offline'))")
    expect(page.get_by_text("You are offline", exact=False).first).to_be_visible()
    page.set_input_files("#photo", IMG)
    page.select_option("#category", "D40")
    page.fill("#description", "Pothole found during offline E2E test")
    page.fill("#landmark", LANDMARK)
    page.get_by_role("button", name="Save report offline").click()
    expect(page.get_by_text("Saved Offline – Waiting for Internet").first).to_be_visible(timeout=10000)
    assert count_matching() == 0, "server must not have the report yet"

    print("3. Reload while offline: app still opens and the report survives")
    page.goto(f"{WEB}/my-reports")
    expect(page.get_by_role("heading", name="My Reports")).to_be_visible(timeout=10000)
    expect(page.get_by_text(LANDMARK, exact=False)).to_be_visible()
    expect(page.get_by_text("Saved Offline – Waiting for Internet").first).to_be_visible()

    print("4. Connection returns: report synchronises automatically")
    ctx.set_offline(False)
    page.evaluate("window.dispatchEvent(new Event('online'))")
    expect(page.get_by_text("Synchronized", exact=True).first).to_be_visible(timeout=20000)
    assert count_matching() == 1, "exactly one incident must exist after sync"

    print("5. Trigger sync again: no duplicate is created")
    page.evaluate("window.dispatchEvent(new Event('online'))")
    page.reload()
    time.sleep(2)
    assert count_matching() == 1

    print("6. Admin login and dashboard")
    page.goto(f"{WEB}{ADMIN_PATH}")
    page.get_by_role("button", name="Fill demo credentials").click()
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("heading", name="Admin Dashboard")).to_be_visible(timeout=10000)
    expect(page.get_by_text("Total reports")).to_be_visible()
    page.wait_for_timeout(1800)  # let chart animations finish
    page.screenshot(path="/tmp/e2e_admin.png", full_page=True)

    print("7. Hazard map shows markers")
    page.goto(f"{WEB}/map")
    page.wait_for_selector(".leaflet-marker-icon", timeout=15000)
    assert page.locator(".leaflet-marker-icon").count() >= 1
    page.locator(".leaflet-marker-icon").first.click()
    page.wait_for_timeout(600)
    page.screenshot(path="/tmp/e2e_map.png")

    assert not errors, f"JS errors: {errors}"
    browser.close()
print("ALL E2E CHECKS PASSED")
sys.exit(0)
