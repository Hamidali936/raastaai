const Section = ({ title, children }) => (
  <section className="card">
    <h2 className="text-lg font-bold text-navy-900">{title}</h2>
    <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700">{children}</div>
  </section>
);

export default function AboutPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">About RaastaAI</h1>
        <p className="mt-1 text-slate-600">Detect the Danger. Prioritize the Repair. Make Every Road Safer.</p>
      </div>
      <Section title="The road safety problem">
        <p>Damaged roads such as potholes and cracks are hazards for drivers, riders and pedestrians. Maintenance teams often learn about them late, receive duplicate complaints, and have no clear way to decide what to fix first. Reporting is even harder where internet access is unreliable.</p>
      </Section>
      <Section title="The RaastaAI solution">
        <p>Citizens photograph damage and submit a report, even while offline. The server analyses the photo, groups likely duplicate reports, and calculates a transparent repair-priority score. Administrators verify reports on a map and dashboard and record repair progress.</p>
      </Section>
      <Section title="AI technology">
        <p>Damage detection uses a YOLO object detector (Ultralytics) trained on road-damage classes from the RDD2022 dataset: D00 longitudinal crack, D10 transverse crack, D20 alligator crack and D40 pothole. A standard pretrained YOLO model does <strong>not</strong> know these classes, so RaastaAI only reports real detections when properly trained weights are installed. Otherwise it runs in a clearly labelled demo mode.</p>
        <p>The priority score is a configurable weighted formula (severity 35%, pedestrian exposure 25%, road importance 20%, independent report count 10%, recency 10%). It is a maintenance-prioritisation aid, <strong>not</strong> a statistically validated probability of an accident.</p>
      </Section>
      <Section title="Jugaad 2.0 theme alignment">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Limited connectivity:</strong> reports are saved in IndexedDB and synced later with duplicate-safe retries.</li>
          <li><strong>Low-end devices:</strong> light PWA, photo compression, AI runs on the server.</li>
          <li><strong>Minimal cost:</strong> open-source software, no sensors, OpenStreetMap.</li>
          <li><strong>Everyday tools:</strong> a smartphone camera and a web browser.</li>
        </ul>
      </Section>
      <Section title="Social impact">
        <p>RaastaAI aims to help communities make hazards visible and help maintenance teams focus on the most urgent repairs first. Its real-world impact has not been measured; it is a hackathon prototype and decision-support tool that does not replace professional inspections or government authorities.</p>
      </Section>
      <Section title="Privacy">
        <p>Photos are stripped of EXIF metadata (including embedded GPS) on upload. Contact details are visible to administrators only. Rejected reports are hidden from the public map.</p>
      </Section>
      <Section title="Future scope">
        <ul className="list-disc space-y-1 pl-5">
          <li>Blocked sidewalks, missing accessibility ramps and waterlogged pedestrian paths. These are <strong>not detected by the AI today</strong>; they need labelled data and trained models first.</li>
          <li>Urdu and Pashto interfaces.</li>
          <li>Real authentication, rate limiting and PostgreSQL for production deployments.</li>
          <li>Field validation of the model and priority weights with road authorities.</li>
        </ul>
      </Section>
    </div>
  );
}
