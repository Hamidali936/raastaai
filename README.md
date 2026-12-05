# RaastaAI - AI-Powered Road Safety & Accessibility Intelligence

> **Detect the Danger. Prioritize the Repair. Make Every Road Safer.**
> Hackathon theme: **Jugaad 2.0 - Innovation Through Constraints**

RaastaAI lets people report road damage (potholes, cracks) from an ordinary phone - **even offline** - then analyses the photo on a server, groups duplicate reports, ranks repairs with an explainable score, and gives administrators a map and dashboard. It is a **decision-support tool**; it does not replace professional road inspection or government authorities.

## What is real and what is not (honesty section)
| Item | Status |
|---|---|
| Offline reporting, sync, idempotency, priority score, duplicates, map, dashboard, auth | Implemented and tested (26 backend tests + browser E2E) |
| YOLO detection code | Implemented. Uses **real predictions only when trained weights exist** at `backend/weights/best.pt` |
| Trained model & accuracy | **Not included.** No accuracy is claimed. Train with `docs/TRAINING.md`; metrics appear only from a real run |
| Without weights | Detection Studio runs in a clearly labelled **DEMO MODE** (illustrative boxes, no confidence). Real reports get `AI not run (demo mode)` - nothing invented |
| Sample incidents | 14 records flagged "Sample data" at invented demo locations |
| Sample photos | Only synthetic test images; add your own licensed photos (`sample_data/README.md`) |
| Demo login | Published credentials, **not production security** |
| Blocked sidewalks / ramps / waterlogging / Urdu / Pashto | Future scope, **not implemented** |

## Quick start (Windows, VS Code, PowerShell)
Requirements: Python 3.11, Node.js 20 LTS, Git.

**Terminal 1 - backend**
```powershell
cd backend
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1          # if blocked: Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```
Open http://localhost:8000/docs. First start creates `raastaai.db`, demo users and sample data.

**Terminal 2 - frontend**
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. (Or run `start-dev.ps1` from the project root after the one-time setup.)

**Demo accounts (demo only)**
| Role | Email | Password |
|---|---|---|
| Administrator | `admin@raastaai.demo` | `Admin@12345` |
| Citizen | `citizen@raastaai.demo` | `Citizen@12345` |

**Admin dashboard is hidden by design.** It is **not linked in the public navigation**. Open it directly at `http://localhost:5173/admins` (preview: `http://localhost:4173/admins`) and sign in with the administrator account above. For a real deployment, set `VITE_ADMIN_PATH` before building to a private path (see `frontend/.env.example`), e.g. `VITE_ADMIN_PATH=/road-ops-7f3a`. Hiding the URL is defence-in-depth only - the API still enforces the admin role on every protected route.

## Testing the offline mode
The service worker is only registered in a production build:
```powershell
cd frontend
npm run build
npm run preview        # http://localhost:4173 (proxies /api to :8000)
```
Open it, then DevTools → Network → **Offline**, submit a report, reload, set back to online - it syncs automatically. Full checklist and automated tests: [docs/TESTING.md](docs/TESTING.md).

## Enable the real AI model (optional)
```powershell
cd backend
pip install -r requirements-ml.txt     # PyTorch + Ultralytics (large)
# place trained weights at backend\weights\best.pt  (see docs/TRAINING.md)
uvicorn app.main:app --reload --port 8000
```
The header badge switches from "demo mode" to "trained model".

## Docker
```bash
docker compose up --build          # http://localhost:8080
INSTALL_ML=true docker compose up --build   # with PyTorch/Ultralytics (needs weights/best.pt)
```
(Docker files were not built in the authoring sandbox - report any issue you hit.)

## Configuration
All settings are environment variables - see `backend/.env.example`: paths, upload limit, `SECRET_KEY`, confidence threshold, duplicate radius/window, and the five priority weights (auto-normalised). Frontend build settings live in `frontend/.env.example`; `VITE_ADMIN_PATH` changes the hidden admin dashboard path (default `/admins`).

## API summary
| Method & path | Purpose | Access |
|---|---|---|
| GET `/api/health` | health + detection mode | public |
| POST `/api/auth/login`, GET `/api/auth/me` | demo login | public / user |
| POST `/api/detect` | detect damage in one image | public |
| POST `/api/reports` | create report (idempotent via `client_report_id`) | public |
| GET `/api/reports/status?ids=` | status of own reports | public (random IDs) |
| GET `/api/reports`, GET/PATCH `/api/reports/{id}` | list / detail / verify, reject, assign, resolve | admin |
| GET `/api/hazards/map` | map data (no photos/contacts) | public |
| POST `/api/priority/score` | compute priority from factors | public |
| GET `/api/analytics`, GET `/api/maintenance/logs` | dashboard, audit log | admin |
| GET `/api/groups`, DELETE `/api/groups/{g}/members/{i}` | duplicate groups / unlink | admin |
| GET `/api/model/metrics` | model status + genuine metrics only | public |

## Project structure
```
backend/app/        main.py config.py database.py models/ schemas/ routes/ services/ security/ utils/
backend/scripts/    train_yolo.py convert_rdd2022_to_yolo.py generate_test_images.py rdd2022.yaml
backend/tests/      26 pytest tests
frontend/src/       pages/ components/ offline/ hooks/ services/ context/
frontend/.env.example  VITE_ADMIN_PATH (hidden admin route, default /admins)
frontend/public/    manifest.json service-worker.js icons/
DESIGN.md           UI decisions: face, accent, layout, screens, flows
e2e/                Playwright offline-flow test
docs/               ARCHITECTURE TESTING TRAINING PRESENTATION GITHUB
```
Development phases map to code: 1 setup · 2 DB/API (`models`, `routes/reports.py`) · 3 detection (`services/detection_service.py`) · 4 priority + duplicates · 5 UI (`pages/`) · 6 map (`MapPage.jsx`) · 7 PWA/offline (`offline/`, `service-worker.js`) · 8 admin (`AdminPage.jsx`, `routes/analytics.py`) · 9 tests + Docker · 10 docs.

## Interface

The UI is a flat, light civic tool built with Tailwind: white cards on a grey canvas, hairline borders, one teal accent, and the Inter typeface. Design tokens live in `frontend/tailwind.config.js` and `frontend/src/index.css`; the reasoning and screen inventory are in [`DESIGN.md`](DESIGN.md).

- Mobile-first at 375px, keyboard-visible focus rings, reduced reliance on colour alone for status.
- Motion is handled by `framer-motion` through shared helpers (`src/components/motion.jsx`): one easing curve, scroll reveals, staggered grids, and count-up stats; `prefers-reduced-motion` is respected.
- Icons come from `lucide-react` for one consistent stroke language.
- Primary citizen flow: `/report` (photo → category → location → submit) with an offline result banner.
- Hidden operator area at `VITE_ADMIN_PATH` (default `/admins`) with stat cards, charts and an incident drawer.

## Known limitations
SQLite single-node storage; demo auth without rate limiting; heuristic pedestrian/road factors; Background Sync only in Chromium browsers (others use retry-on-reconnect); map tiles need internet; uploaded images are served by unguessable URL, not per-user auth; analysis runs after sync, not on the phone.

## Licences & attribution
Ultralytics YOLO: AGPL-3.0 (or commercial licence). RDD2022 dataset: https://github.com/sekilab/RoadDamageDetector - follow its licence and citation terms. Map data © OpenStreetMap contributors (ODbL), shown on every map; the public tile server has a usage policy, so use your own tile source for heavy traffic. Leaflet (BSD-2), React, FastAPI, SQLAlchemy, Recharts, Tailwind (permissive licences).
