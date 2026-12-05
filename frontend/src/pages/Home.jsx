import { Link } from "react-router-dom";
import { Camera, Cpu, Map, ClipboardCheck, WifiOff, Smartphone, Coins, Wrench, ShieldCheck, Users } from "lucide-react";

const steps = [
  { icon: Camera, title: "1. Photograph", text: "Take a photo of a pothole or crack with any smartphone. Add GPS or a nearby landmark." },
  { icon: WifiOff, title: "2. Save, even offline", text: "The report and photo are stored on the phone and upload automatically when the internet returns." },
  { icon: Cpu, title: "3. Analyse & prioritise", text: "The server checks the photo with a road-damage model (when trained weights are installed) and calculates a repair-priority score." },
  { icon: ClipboardCheck, title: "4. Review & repair", text: "Administrators verify reports, see duplicates grouped together, and track maintenance on a map and dashboard." },
];

const jugaad = [
  { icon: WifiOff, title: "Limited connectivity", items: ["Offline-first reporting", "Local storage in the browser", "Automatic sync when online"] },
  { icon: Smartphone, title: "Low-end devices", items: ["Lightweight web app (PWA)", "AI runs on the server", "Photos compressed before upload"] },
  { icon: Coins, title: "Minimal cost", items: ["Open-source stack", "No special sensors", "OpenStreetMap, no paid APIs"] },
  { icon: Wrench, title: "Everyday tools", items: ["Smartphone camera", "GPS or typed landmark", "Familiar web interface"] },
];

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="rounded-2xl bg-navy-900 px-6 py-12 text-center text-white">
        <h1 className="text-4xl font-extrabold sm:text-5xl">RaastaAI</h1>
        <p className="mt-2 text-lg font-medium text-teal-500">AI-Powered Road Safety &amp; Accessibility Intelligence</p>
        <p className="mx-auto mt-4 max-w-xl text-slate-200">Detect the Danger. Prioritize the Repair. Make Every Road Safer.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/report" className="btn bg-teal-500 px-6 py-3 text-white hover:bg-teal-600">Report Road Damage</Link>
          <Link to="/map" className="btn border border-white/40 px-6 py-3 text-white hover:bg-white/10"><Map size={16} /> View Hazard Map</Link>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-navy-900">How it works</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card">
              <Icon className="text-teal-600" />
              <h3 className="mt-3 font-semibold text-navy-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-navy-900">Benefits</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="card"><Users className="text-teal-600" /><h3 className="mt-3 font-semibold">Communities get a voice</h3><p className="mt-1 text-sm text-slate-600">Anyone with a phone can flag a hazard without special apps or hardware.</p></div>
          <div className="card"><ClipboardCheck className="text-teal-600" /><h3 className="mt-3 font-semibold">Explainable priorities</h3><p className="mt-1 text-sm text-slate-600">Every score shows the factors behind it, and the weights are configurable.</p></div>
          <div className="card"><ShieldCheck className="text-teal-600" /><h3 className="mt-3 font-semibold">Honest by design</h3><p className="mt-1 text-sm text-slate-600">The app always says whether a result is a real model prediction, demo output, or sample data.</p></div>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-navy-900">Built for Jugaad 2.0: innovation through constraints</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {jugaad.map(({ icon: Icon, title, items }) => (
            <div key={title} className="card">
              <Icon className="text-warn" />
              <h3 className="mt-3 font-semibold text-navy-900">{title}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
        <p className="mt-6 rounded-xl bg-teal-50 p-4 text-center font-medium text-teal-800">
          “RaastaAI does not require expensive infrastructure or powerful smartphones. It turns everyday devices into tools for safer roads.”
        </p>
      </section>
    </div>
  );
}
