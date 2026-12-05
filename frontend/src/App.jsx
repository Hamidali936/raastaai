import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import ReportPage from "./pages/ReportPage";
import DetectPage from "./pages/DetectPage";
import MyReportsPage from "./pages/MyReportsPage";
import AboutPage from "./pages/AboutPage";
import { ADMIN_PATH } from "./services/config";

// Heavy pages (Leaflet, Recharts) load on demand: faster first load on weak phones.
const MapPage = lazy(() => import("./pages/MapPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));

const Loading = () => (
  <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted" role="status">
    <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-brand-600" aria-hidden />
    Loading…
  </div>
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/detect" element={<DetectPage />} />
          <Route path="/map" element={<Suspense fallback={<Loading />}><MapPage /></Suspense>} />
          <Route path="/my-reports" element={<MyReportsPage />} />
          {/* Hidden operator area: not linked publicly, path configurable via VITE_ADMIN_PATH. */}
          <Route path={ADMIN_PATH} element={<Suspense fallback={<Loading />}><AdminPage /></Suspense>} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </>
  );
}
