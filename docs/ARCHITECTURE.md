# Architecture

```
 CITIZEN PHONE (PWA)                              SERVER
┌─────────────────────────────────┐             ┌──────────────────────────────────────┐
│ React + Vite + Tailwind          │             │ FastAPI                              │
│ ┌─────────────┐ ┌─────────────┐ │   HTTPS     │  routes/   reports, detect, map,     │
│ │ Report form │ │ Hazard map  │ │ ──────────► │            analytics, priority, ...  │
│ └──────┬──────┘ └─────────────┘ │             │  services/ detection (YOLO|demo)     │
│        ▼                        │ ◄────────── │            priority, duplicates,     │
│  IndexedDB queue ──► sync       │    JSON     │            sync, seed                │
│  (photo Blob + fields)          │             │  SQLite (metadata) + uploads/ (files)│
│ Service Worker (cache shell,    │             └──────────────────────────────────────┘
│  OSM tiles, map data)           │
└─────────────────────────────────┘
```

## Offline sync, step by step
1. The form compresses the photo (max 1280 px, JPEG 80%) and writes the report to IndexedDB with a random `clientReportId`. This happens **even when online**.
2. If online, the queue uploads immediately; if not, the UI shows "Saved Offline – Waiting for Internet".
3. Triggers that retry the queue: the `online` event, tab becoming visible, a 30 s timer, app start, and Background Sync (where supported - Chromium). Browsers without Background Sync (e.g. Safari/Firefox) simply use the other triggers.
4. `POST /api/reports` is idempotent: a repeated `client_report_id` returns the existing incident (HTTP 200, `created:false`) instead of creating another.
5. Only after a 200/201 does the phone mark the record `synced` and free the photo. Network errors/5xx keep it `pending`; a definite 4xx rejection marks it `failed` but the data stays on the device.

## Data model
`users`, `incidents` (UNIQUE `client_report_id`), `detections`, `report_groups`, `report_group_members`, `maintenance_logs`. Images are files in `uploads/` named with random 128-bit names; only the path is stored in SQLite. EXIF (including GPS) is stripped on upload.

## Priority score (configurable, explainable)
`score = Σ weight × factor(0-100)`, defaults severity 35 / pedestrian 25 / road importance 20 / report count 10 / recency 10 (env `WEIGHT_*`, auto-normalised). Levels: 80+ Critical, 60-79 High, 40-59 Medium, below 40 Low. Pedestrian exposure and road importance are keyword heuristics on the landmark/description that an administrator can override. The breakdown is stored with each incident. It is **not** an accident probability.

## Duplicate detection
Same category, within `DUPLICATE_RADIUS_M` (30 m) and `DUPLICATE_WINDOW_DAYS` (30 d) → reports are linked in a group (never deleted). Each group member shows live distance and description similarity. Admins can unlink wrongly grouped reports. More independent reports in a group raise its priority.

## Hidden admin area
The admin dashboard is not included in the public navigation. It is served at
`/admins` by default; set `VITE_ADMIN_PATH` at build time to use a private path
for a deployment. This hides the entry point from ordinary visitors ("security
by obscurity") but is not the security boundary: every admin API route checks
the user's role from the database, so guessing the URL still requires valid
administrator credentials.

## Detection modes
* **model**: weights at `WEIGHTS_PATH` + `ultralytics` installed → real predictions, stored in `detections`.
* **demo**: no weights and `DEMO_MODE=true` → Detection Studio shows illustrative boxes stamped "DEMO MODE", with **no confidence value**. For real citizen reports in demo mode nothing is invented: `ai_status = skipped_demo_mode`.
* **unavailable**: no weights and `DEMO_MODE=false` → `/api/detect` returns 503.

## Future expansion hooks (not implemented as AI)
`utils/constants.py` lists accessibility categories (blocked sidewalk, missing ramp, waterlogged path) that could be added as manual report categories. They are **not** detected by the AI. Urdu/Pashto: wrap UI strings in an i18n layer (e.g. i18next) and add RTL styles.
