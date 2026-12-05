import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import ReportPage from "./pages/ReportPage";
import DetectPage from "./pages/DetectPage";
import MyReportsPage from "./pages/MyReportsPage";
import AboutPage from "./pages/AboutPage";

// Heavy pages (Leaflet, Recharts) load on demand: faster first load on weak phones.
const MapPage = lazy(() => import("./pages/MapPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const Loading = () => <p className="text-sm text-slate-500">Loading…</p>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/detect" element={<DetectPage />} />
        <Route path="/map" element={<Suspense fallback={<Loading />}><MapPage /></Suspense>} />
        <Route path="/my-reports" element={<MyReportsPage />} />
        <Route path="/admin" element={<Suspense fallback={<Loading />}><AdminPage /></Suspense>} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
