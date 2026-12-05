import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Check,
  ClipboardCheck,
  CloudOff,
  Coins,
  Cpu,
  ImagePlus,
  Map,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  WifiOff,
  Wrench,
} from "lucide-react";

const steps = [
  {
    icon: Camera,
    title: "Photograph",
    text: "Take a photo of a pothole or crack with any smartphone. Add GPS or a nearby landmark.",
  },
  {
    icon: WifiOff,
    title: "Save, even offline",
    text: "The report and photo are stored on the phone and upload automatically when the internet returns.",
  },
  {
    icon: Cpu,
    title: "Analyse & prioritise",
    text: "The server checks the photo with a road-damage model when weights are installed and scores repair priority.",
  },
  {
    icon: ClipboardCheck,
    title: "Review & repair",
    text: "Administrators verify reports, see likely duplicates, and track maintenance on a map and dashboard.",
  },
];

const benefits = [
  {
    icon: Users,
    title: "Communities get a voice",
    text: "Anyone with a phone can flag a hazard — no special apps, sensors or hardware required.",
  },
  {
    icon: ClipboardCheck,
    title: "Explainable priorities",
    text: "Every score shows the factors behind it, and the weights are configurable for each road authority.",
  },
  {
    icon: ShieldCheck,
    title: "Honest by design",
    text: "The app always says whether a result is a real model prediction, demo output, or sample data.",
  },
];

const constraints = [
  {
    icon: WifiOff,
    title: "Limited connectivity",
    text: "Offline-first reporting, local browser storage, and automatic sync when online.",
  },
  {
    icon: Smartphone,
    title: "Low-end devices",
    text: "A lightweight PWA, server-side AI, and photo compression before upload.",
  },
  {
    icon: Coins,
    title: "Minimal cost",
    text: "Open-source stack, no special sensors, and OpenStreetMap instead of paid APIs.",
  },
  {
    icon: Wrench,
    title: "Everyday tools",
    text: "A smartphone camera, GPS or a typed landmark, and a familiar web interface.",
  },
];

const trust = [
  { icon: CloudOff, label: "Works offline" },
  { icon: Smartphone, label: "No special hardware" },
  { icon: Cpu, label: "Explainable AI" },
  { icon: ShieldCheck, label: "Honest by design" },
];

export default function Home() {
  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-28 size-80 rounded-full bg-brand-100/70 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 size-80 rounded-full bg-sky-100/60 blur-3xl" />
        </div>

        <div className="relative grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:p-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
              <Sparkles size={13} aria-hidden />
              Jugaad 2.0 · offline-first road safety
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl">
              Safer roads start with <span className="text-brand-700">a photo.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-7 text-muted sm:text-lg">
              Spot a pothole or crack? Report it in seconds — even without internet. RaastaAI
              analyses the photo, groups duplicates, and ranks repairs with an explainable score.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/report" className="btn-primary h-11 min-h-11 px-5">
                Report road damage
                <ArrowRight size={16} aria-hidden />
              </Link>
              <Link to="/map" className="btn-outline h-11 min-h-11 px-5">
                <Map size={16} aria-hidden />
                View hazard map
              </Link>
            </div>

            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <li className="inline-flex items-center gap-2">
                <Check size={15} className="text-brand-600" aria-hidden /> No account needed
              </li>
              <li className="inline-flex items-center gap-2">
                <Check size={15} className="text-brand-600" aria-hidden /> Verified by operators
              </li>
              <li className="inline-flex items-center gap-2">
                <Check size={15} className="text-brand-600" aria-hidden /> Free &amp; open source
              </li>
            </ul>
          </div>

          {/* Illustrative report preview */}
          <div className="relative mx-auto w-full max-w-sm" aria-label="Example of a road damage report">
            <div className="rounded-2xl border border-line bg-surface p-4 shadow-popover">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">New report</p>
                <span className="badge bg-amber-50 text-amber-800">
                  <CloudOff size={12} aria-hidden /> Saved offline
                </span>
              </div>

              <div className="mt-3 grid h-36 place-items-center rounded-xl border-2 border-dashed border-line-strong bg-surface-muted">
                <div className="text-center">
                  <ImagePlus className="mx-auto text-slate-400" size={26} aria-hidden />
                  <p className="mt-2 text-xs font-medium text-muted">Pothole photo added</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="badge bg-slate-100 text-ink-soft">D40 · Pothole</span>
                <span className="badge bg-red-50 text-red-700">
                  <span className="size-1.5 rounded-full bg-red-600" aria-hidden /> Critical · 87
                </span>
              </div>

              <div className="mt-3 space-y-2 border-t border-line pt-3 text-xs text-muted">
                <p className="flex items-center gap-2">
                  <MapPin size={14} className="text-brand-600" aria-hidden />
                  Main bazaar road, near the school gate
                </p>
                <p className="flex items-center gap-2">
                  <WifiOff size={14} className="text-amber-600" aria-hidden />
                  Stored on device · uploads when online
                </p>
              </div>
            </div>

            <div className="absolute -bottom-4 -left-3 hidden w-44 rounded-xl border border-line bg-surface p-3 shadow-popover sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Why this priority</p>
              <div className="mt-2 space-y-1.5">
                {[
                  ["Severity", "92%"],
                  ["Exposure", "78%"],
                  ["Recency", "64%"],
                ].map(([label, width]) => (
                  <div key={label}>
                    <div className="flex justify-between text-[10px] text-muted">
                      <span>{label}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 rounded-full bg-slate-100">
                      <div className="h-1.5 rounded-full bg-brand-500" style={{ width }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-6 text-center text-[10px] uppercase tracking-wider text-muted/70 sm:mt-5">
              Illustrative report
            </p>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        {trust.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-3 bg-surface px-4 py-4 sm:px-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
              <Icon size={17} aria-hidden />
            </span>
            <span className="text-sm font-medium text-ink-soft">{label}</span>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section>
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-2">From a smartphone photo to a safer road</h2>
          <p className="prose-lede mt-2">
            Four steps connect citizens, AI analysis, and maintenance teams — with offline support built in
            at every stage.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon size={19} aria-hidden />
                </span>
                <span className="text-xs font-semibold tabular-nums text-muted/60">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section>
        <div className="max-w-2xl">
          <p className="eyebrow">Why it matters</p>
          <h2 className="section-title mt-2">Built for the people who use the road every day</h2>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon size={19} aria-hidden />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Jugaad constraints */}
      <section className="overflow-hidden rounded-3xl bg-navy-900 p-6 text-white sm:p-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-200">Jugaad 2.0</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
            Innovation through constraints
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            RaastaAI does not require expensive infrastructure or powerful smartphones. It turns everyday
            devices into tools for safer roads.
          </p>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {constraints.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-brand-200">
                <Icon size={18} aria-hidden />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="rounded-3xl border border-brand-100 bg-brand-50 p-6 sm:p-10">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-brand-900 sm:text-2xl">
              See a road hazard right now?
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-brand-800/80">
              Report it before you forget. It takes less than a minute, and it saves even when you are offline.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/report" className="btn-primary h-11 min-h-11 px-5">
              <Camera size={16} aria-hidden /> Report damage
            </Link>
            <Link to="/detect" className="btn-outline h-11 min-h-11 border-brand-200 bg-white px-5">
              Try AI detection
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
