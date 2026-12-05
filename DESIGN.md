# Interface design

The evon:ui-ux skill reads this file before building. Edit it by hand; if it disagrees with the code, the code wins.

## Product
- Product: RaastaAI — citizen road-damage reporting and repair prioritisation
- Users: citizens on phones (often offline), plus road-authority operators in the admin area
- Core task: photograph a hazard, pin its location, then review/verify and track repairs
- Platform: mobile-first responsive web (PWA), admin used on desktop
- Differentiator: reports work offline and every priority score is explainable

## Interface
- Face: flat light civic tool (P13): top navigation, white content area on a grey canvas, hairline borders, no decorative gradients in content cards
- Accent: teal `#0d9488` (tokens `brand-*`), used for primary actions and active states only
- Style: flat (P6); single shadow level for overlays/drawers (`shadow-popover`, `shadow-drawer`)
- Type: one family, Inter — weight carries hierarchy (600 headings, 400 body, 500 labels)
- Colour ratio: ~95% neutral surfaces, ~5% accent; status uses semantic red/amber/blue/emerald
- Corners: one scale (`rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl` for hero)
- Page rhythm: shell `max-w-6xl`, content cards `rounded-2xl border border-line bg-surface`

## Motion & iconography
- Library: `framer-motion` (shared helpers in `frontend/src/components/motion.jsx`).
- One easing curve (`EASE = [0.22, 1, 0.36, 1]`); one stagger rhythm (70 ms); no bouncing or long choreography.
- Scroll reveals (`<Reveal>`) fade + rise once per section; grids use `<Stagger>` / `<StaggerItem>`.
- Page changes fade/slide in the outlet; the mobile menu and result panels animate height/opacity.
- Numbers on dashboards use `<CountUp>`; priority bars animate width on reveal.
- `MotionConfig reducedMotion="user"` plus a CSS `prefers-reduced-motion` fallback disable transform motion.
- Icons: `lucide-react` only, 1.5–2 px strokes, sized 13–22 px; icons support labels, never replace them.

## User instructions
- Admin dashboard stays off the public nav; open the configured `VITE_ADMIN_PATH` (default `/admins`)
- Keep the project flat and light; no dark mode

## Screens built
- `/` Home: hero + illustrative report card, trust strip, how-it-works, benefits, constraints, CTA
- `/report` Report damage: 4-step form (photo, category cards + description, location, contact) with offline result banner
- `/detect` AI studio: upload panel + labelled result panel with confidence table
- `/map` Hazard map: filter bar, full map with legend, sticky incident detail panel
- `/my-reports` My reports: summary stats, sync state, offline queue actions
- `/about` About: hero, at-a-glance sidebar, methodology sections
- `/admins` Admin: stat cards, charts, filterable incidents table, incident drawer

## Flows
Report: Home `/` → Report `/report` → result banner → My reports `/my-reports`.
| # | From | User action | To | Type |
| --- | --- | --- | --- | --- |
| 1 | Home `/` | "Report road damage" | Report `/report` | Main |
| 2 | Report `/report` | Submit (online) | Synced confirmation → My reports | Main |
| 3 | Report `/report` | Submit (offline) | Offline banner → My reports | Branch |
| 4 | My reports `/my-reports` | "Retry now" when online | Queue uploads → status updates | Recovery |
| 5 | Hidden entry | Operator opens admin path + signs in | Admin `/admins` | Operator |
| 6 | Admin `/admins` | "View" an incident | Incident drawer → verify/assign | Main |
