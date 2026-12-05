import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = { "/api": { target: "http://127.0.0.1:8000", changeOrigin: true } };

// Dev server (5173) and `vite preview` (4173) both forward /api to FastAPI.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
});
