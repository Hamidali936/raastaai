import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  Coins,
  Database,
  EyeOff,
  Lock,
  Map as MapIcon,
  Phone,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Telescope,
  Users,
  Wrench,
} from "lucide-react";
import { EASE, Reveal } from "../components/motion";

const pillars = [
  { icon: Users, label: "Citizen reporting" },
  { icon: BrainCircuit, label: "Explainable AI" },
  { icon: MapIcon, label: "Repair prioritisation" },
  { icon: ShieldCheck, label: "Honest by design" },
];

function Section({ id, icon: Icon, title, children }) {
  return (
    <motion.section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 sm:p-6"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon size={18} aria-hidden />
        </span>
        <h2 className="text-base font-semibold tracking-tight text-ink sm:text-lg">{title}</h2>
      </div>
      <div className="mt-3 space-y-3 text-sm leading-7 text-ink-soft">{children}</div>
    </motion.section>
  );
}

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <Reveal as="header" className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
              <Sparkles size={13} aria-hidden /> Jugaad 2.0 · road safety
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              About RaastaAI
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-muted">
              Detect the danger. Prioritise the repair. Make every road safer.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-ink-soft">
              RaastaAI is a citizen-powered, offline-first road hazard reporting prototype. It turns an
              everyday smartphone photo into a structured, prioritised maintenance signal for road crews.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link to="/report" className="btn-primary h-11 min-h-11 px-5">
                Report road damage <ArrowRight size={16} aria-hidden />
              </Link>
              <Link to="/map" className="btn-outline h-11 min-h-11 px-5">
                <MapIcon size={16} aria-hidden /> View hazard map
              </Link>
            </div>
          </div>

          <ul className="grid grid-cols-2 gap-2">
            {pillars.map(({ icon: Icon, label }) => (
              <li key={label} className="group flex items-center gap-2.5 rounded-xl border border-line bg-surface-muted px-3 py-3 transition-colors duration-200 hover:border-brand-200 hover:bg-surface">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand-700 ring-1 ring-line transition-transform duration-200 group-hover:scale-110">
                  <Icon size={16} aria-hidden />
                </span>
                <span className="text-xs font-medium leading-tight text-ink-soft">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-4">
          <Section id="problem" icon={Target} title="The road safety problem">
            <p>
              Damaged roads such as potholes and cracks are hazards for drivers, riders and pedestrians.
              Maintenance teams often learn about them late, receive duplicate complaints, and have no clear
              way to decide what to fix first. Reporting is even harder where internet access is unreliable.
            </p>
          </Section>

          <Section id="solution" icon={Wrench} title="The RaastaAI solution">
            <p>
              Citizens photograph damage and submit a report, even while offline. The server analyses the
              photo, groups likely duplicate reports, and calculates a transparent repair-priority score.
              Administrators verify reports on a map and dashboard, then record repair progress.
            </p>
          </Section>

          <Section id="ai" icon={BrainCircuit} title="AI technology">
            <p>
              Damage detection uses a YOLO object detector (Ultralytics) trained on road-damage classes from
              the RDD2022 dataset: D00 longitudinal crack, D10 transverse crack, D20 alligator crack and D40
              pothole. A standard pretrained YOLO model does <strong>not</strong> know these classes, so
              RaastaAI only reports real detections when properly trained weights are installed. Otherwise it
              runs in a clearly labelled demo mode.
            </p>
            <p>
              The priority score is a configurable weighted formula (severity 35%, pedestrian exposure 25%,
              road importance 20%, independent report count 10%, recency 10%). It is a maintenance
              prioritisation aid, <strong>not</strong> a statistically validated probability of an accident.
            </p>
          </Section>

          <Section id="jugaad" icon={Coins} title="Jugaad 2.0 theme alignment">
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Limited connectivity:</strong> reports are saved in IndexedDB and synced later with duplicate-safe retries.</li>
              <li><strong>Low-end devices:</strong> a lightweight PWA, photo compression, and AI that runs on the server.</li>
              <li><strong>Minimal cost:</strong> open-source software, no sensors, and OpenStreetMap instead of paid APIs.</li>
              <li><strong>Everyday tools:</strong> a smartphone camera and a web browser.</li>
            </ul>
          </Section>

          <Section id="impact" icon={Users} title="Social impact">
            <p>
              RaastaAI aims to help communities make hazards visible and help maintenance teams focus on the
              most urgent repairs first. Its real-world impact has not been measured; it is a hackathon
              prototype and decision-support tool that does not replace professional inspections or government
              authorities.
            </p>
          </Section>

          <Section id="privacy" icon={Lock} title="Privacy">
            <p>
              Photos are stripped of EXIF metadata (including embedded GPS) on upload. Contact details are
              visible to administrators only. Rejected reports are hidden from the public map.
            </p>
          </Section>

          <Section id="future" icon={Telescope} title="Future scope">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Blocked sidewalks, missing accessibility ramps and waterlogged pedestrian paths. These are{" "}
                <strong>not detected by the AI today</strong>; they need labelled data and trained models first.
              </li>
              <li>Urdu and Pashto interfaces.</li>
              <li>Real authentication, rate limiting and PostgreSQL for production deployments.</li>
              <li>Field validation of the model and priority weights with road authorities.</li>
            </ul>
          </Section>
        </div>

        <Reveal as="aside" className="self-start lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">At a glance</h2>
            <dl className="mt-3 space-y-3 text-sm">
              {[
                ["Built for", "Jugaad 2.0 hackathon"],
                ["Input", "Smartphone photo + location"],
                ["Detection", "YOLO · RDD2022 classes"],
                ["Offline", "IndexedDB queue + auto-sync"],
                ["Maps", "OpenStreetMap (ODbL)"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">{k}</dt>
                  <dd className="mt-0.5 text-ink-soft">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-3 rounded-2xl border border-line bg-surface-muted p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <EyeOff size={15} className="text-brand-700" aria-hidden /> Honesty notice
            </p>
            <p className="mt-1.5 text-xs leading-6 text-muted">
              This is a prototype. Results are clearly labelled as real model predictions, demo output, or
              sample data. It does not replace professional road inspections.
            </p>
          </div>

          <div className="mt-3 rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm font-semibold text-ink">Contact &amp; code</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="https://github.com/Hamidali936/raastaai" target="_blank" rel="noreferrer" className="link inline-flex items-center gap-2">
                  <Database size={14} aria-hidden /> Source code
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-muted">
                <Phone size={14} aria-hidden /> Contact admins via the report form
              </li>
            </ul>
          </div>
        </Reveal>
      </div>

      <Reveal className="rounded-3xl border border-brand-100 bg-brand-50 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-brand-900">See a hazard on your route?</h2>
            <p className="mt-1 text-sm leading-6 text-brand-800/80">Report it in under a minute — it saves even when you are offline.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/report" className="btn-primary h-10 min-h-10 px-4"><Smartphone size={15} aria-hidden /> Report damage</Link>
            <Link to="/detect" className="btn-outline h-10 min-h-10 border-brand-200 bg-white px-4"><ScanSearch size={15} aria-hidden /> Try AI detection</Link>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
