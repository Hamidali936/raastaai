# Testing

## 1. Automated backend tests (26 tests)
```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pytest -q
```
Expected: `26 passed`. They use a temporary database and upload folder and cover: server health & tables, valid/invalid/oversized/empty/fake uploads, detection structure and demo-mode honesty, report saving, location validation, **idempotent re-sync (no extra incident)**, priority maths (the 81.5 example), level boundaries, custom weights, duplicate grouping/unlinking (nothing deleted), role-based access, tampered tokens, contact-info privacy, image path traversal, admin workflow + audit log, map filters, analytics equal to database counts, demo seed labelling, and that model metrics are never fabricated.

## 2. Automated browser test of the offline flow
```powershell
# terminal 1 (backend/):     uvicorn app.main:app --port 8000
# terminal 2 (frontend/):    npm run build ; npm run preview      # http://127.0.0.1:4173
# terminal 3 (project root):
pip install playwright requests ; playwright install chromium
python e2e/test_offline_flow.py
```
It loads the PWA, goes **offline**, submits a report ("Saved Offline – Waiting for Internet"), reloads offline (report survives), goes online (report synchronises), confirms **exactly one** incident exists, logs into the admin dashboard and checks that map markers render. Expected last line: `ALL E2E CHECKS PASSED`.

## 3. Manual checklist
| # | Check | How | Expected |
|---|---|---|---|
| 1 | Backend starts | `uvicorn app.main:app --reload --port 8000` | http://localhost:8000/api/health → `"status":"ok"` |
| 2 | Frontend starts | `npm run dev` | http://localhost:5173 loads, badge "Server online" |
| 3 | Tables created | open `backend/raastaai.db` (e.g. DB Browser for SQLite) | tables users, incidents, detections, report_groups, report_group_members, maintenance_logs |
| 4 | Upload works | Detection Studio → choose `sample_data/synthetic_test_1.jpg` → Detect | annotated image + orange DEMO banner (no weights) |
| 5 | Invalid upload rejected | choose a `.txt`/`.gif`/renamed file | error message, nothing saved |
| 6 | Detection output valid | `/docs` → POST /api/detect | JSON with `mode`, `is_real_prediction`, `detections[]`, `annotated_image_url` |
| 7 | Report saved | Report page → submit | "Report submitted and synchronized", appears in admin table |
| 8 | Offline survives reload | DevTools → Network → **Offline**, submit, reload (use `npm run build; npm run preview`) | still listed in My Reports as pending |
| 9 | Sync on reconnect | switch Network back to **No throttling** | status becomes "Synchronized" within seconds |
| 10 | No duplicate on retry | click "Sync now" again / reload | still one incident in admin table |
| 11 | Priority correct | `/docs` → POST /api/priority/score with 90/80/70/60/100 | `score: 81.5`, `Critical` |
| 12 | Map markers | Hazard Map | coloured markers; click shows details; filters work |
| 13 | Admin actions | open the hidden `/admins` path → log in → View → Verify / Reject (reason) / Assign / Resolve | status pills change; History lists each change |
| 14 | Dashboard matches DB | compare cards with the incidents table total | numbers agree |
| 15 | Citizen cannot use admin API | login as `citizen@raastaai.demo` / `Citizen@12345` in `/docs` → GET /api/reports | 403 |
| 16 | Admin area hidden | public header on any page | no "Admin Dashboard" link; `/admin` shows the normal site, `/admins` is the dashboard |

## What has and has not been verified
Verified by automated runs while building: backend tests, production frontend build, and the offline browser flow in headless Chromium. **Not verified here:** Docker builds, Windows PowerShell scripts, real YOLO inference (needs your trained weights), Background Sync on a real phone, OSM tile loading (the build sandbox had no internet).
