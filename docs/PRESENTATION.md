# RaastaAI - Hackathon presentation kit (Theme 01: Jugaad 2.0)

## Slide outline (8-10 slides, about 5 minutes)
1. **Title** - RaastaAI: "Detect the Danger. Prioritize the Repair. Make Every Road Safer." Team, theme.
2. **The problem** - Damaged roads are hazards; authorities learn late, get duplicate complaints, cannot easily rank repairs; reporting is hard on weak connections. (Use only facts you can cite; add a sourced local statistic if you have one. Do not invent numbers.)
3. **Our user & constraints** - A citizen with a low-end phone and unreliable internet; a small maintenance office with no budget for sensors. Map to the four Jugaad constraints.
4. **Solution overview** - Photo → saved offline → synced → AI check → duplicate grouping → priority score → map + dashboard.
5. **Live demo** (see script below).
6. **Offline-first design** - IndexedDB queue, idempotent sync via client report ID, retry on reconnect, Background Sync where supported. "Never lose a report."
7. **Explainable prioritisation** - Show the formula and the "Why this priority?" panel. Say clearly: configurable maintenance score, not an accident probability.
8. **AI approach & honesty** - YOLO on RDD2022 classes D00/D10/D20/D40; server-side inference; demo mode is labelled; metrics shown only if a real validation run produced them.
9. **Jugaad 2.0 alignment** - Limited connectivity / low-end devices / minimal cost / everyday tools (table). Key message: "RaastaAI does not require expensive infrastructure or powerful smartphones. It turns everyday devices into tools for safer roads."
10. **Roadmap & ask** - Train and validate on local data, accessibility hazards (sidewalks, ramps, waterlogging) once labelled data exists, Urdu/Pashto UI, real authentication & PostgreSQL, pilot with a local authority.

## 2-3 minute live demo script
Prep: backend + `npm run build && npm run preview` running; open http://localhost:4173 in a phone-sized window; admin logged out; DevTools Network tab ready; one photo from `sample_data/`.

| Time | Do | Say |
|---|---|---|
| 0:00 | Home page | "RaastaAI turns any phone into a road-safety sensor, even with bad internet." |
| 0:15 | AI Detection Studio → upload → Detect | "This is the detection module. We have no trained weights loaded right now, so it shows an **orange DEMO banner** - we never pass off mock output as AI." (If you have trained weights: "Real model prediction, with confidence.") |
| 0:40 | Report page → turn on DevTools **Offline** | "Now the connection drops - this is the hard case." |
| 0:50 | Fill form (photo, category, landmark/GPS) → Save report offline | "Saved Offline – Waiting for Internet. The photo and data are on the phone." |
| 1:10 | Reload → My Reports | "Even after a reload it is still there." |
| 1:20 | Turn network back on | "Connection returns - it syncs by itself, and a stable ID means retries can't create duplicates." Show "Synchronized". |
| 1:40 | Hazard Map | "Markers: colour = priority, shape = damage type. Sample data is labelled." Click one. |
| 2:00 | Open `/admins` directly, then Admin login (use "Fill demo credentials") | "The admin area is intentionally not in the public menu; you reach it by its own path. Demo login - not production security." Show cards and charts. |
| 2:20 | Open an incident → "Why this priority?" → Verify → Assign → Resolve | "Every score is explainable; every action is logged." |
| 2:45 | Close | "Offline-first, low-cost, honest AI. Technology for safer roads, built for real-world constraints." |

Fallback if something breaks: show `docs/TESTING.md` results and the recorded E2E run; the Detection Studio, map and admin all work without internet except map tiles.

## Judge questions and honest answers
**Is the AI really detecting potholes?** The code supports a real YOLO model trained on RDD2022 classes and uses it automatically when weights are present. If we show the demo without trained weights we say so on screen. We only quote metrics from an actual validation run in `weights/metrics.json`; otherwise the app says none are available. (Adjust this answer to your real situation before presenting.)

**What accuracy does it have?** Only state what your own validation run reports, and describe it as held-out validation on the dataset, not a field trial. Without a training run we make no accuracy claim.

**Why not run the AI on the phone?** Low-end phones are slow and battery-limited. Running inference on the server keeps the app light; the phone only needs to take a photo and store it. The trade-off is that analysis happens after sync.

**What happens with no internet at all?** The app shell is cached by the service worker, the report and photo are stored in IndexedDB, and sync is retried on reconnect. The app must have been opened once online. Map tiles need internet, but coordinates or a landmark can be typed.

**How do you avoid duplicate reports and duplicate uploads?** Uploads: a stable client-generated ID is a UNIQUE key on the server, so repeats return the existing incident. Different people reporting the same pothole: reports of the same category within 30 m and 30 days are linked into a group (never deleted); the group size raises the priority and admins can unlink mistakes.

**Is the priority score scientific?** No. It is a transparent, configurable weighted score (35/25/20/10/10) for ranking maintenance work, with every factor shown. Pedestrian exposure and road importance are keyword heuristics that admins can override. It is not a probability of an accident and would need validation with road authorities.

**Can people fake reports?** Possibly. That is why reports start "pending", admins verify or reject with a reason, rejected reports are hidden from the map, and duplicates raise confidence. Production would add rate limiting, accounts and photo-consistency checks.

**Security and privacy?** Passwords are PBKDF2-hashed; admin routes check the role in the database; uploads are validated (type, size, content), renamed with random names, and re-encoded so EXIF/GPS metadata is stripped; contact details are admin-only. The demo login uses published credentials and is **not** production security - production needs real accounts, HTTPS, rate limiting and PostgreSQL.

**What does it cost to run?** Open-source stack, SQLite, OpenStreetMap, no paid APIs; it runs on a laptop or a small VPS. Training uses free Colab GPUs. (OSM's public tile servers have a usage policy; heavy use needs your own tiles.)

**What about accessibility hazards (ramps, blocked sidewalks)?** The architecture has hooks for extra categories, but the AI does not detect them today - that needs labelled data. We list it honestly as future scope.

**What are the licences?** Ultralytics YOLO is AGPL-3.0 (or commercial), RDD2022 has its own citation/licence terms, Leaflet is BSD-2, OpenStreetMap data is ODbL (attribution shown), React/FastAPI/etc. are permissive. We cite the dataset and state these in the README.

**What would you do next?** Train on local roads, validate with a pilot, add Urdu/Pashto, real authentication, and an accessibility-hazard model once labelled data exists.
