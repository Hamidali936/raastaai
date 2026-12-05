import axios from "axios";

const TOKEN_KEY = "raastaai_token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

// In dev/preview Vite proxies "/api"; in Docker nginx does.
const api = axios.create({ baseURL: "/api", timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      window.dispatchEvent(new Event("raastaai:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = "Something went wrong.") => {
  if (!error.response) return "Cannot reach the server. Check your connection.";
  const d = error.response.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg).join("; ");
  return fallback;
};

export const getHealth = () => api.get("/health").then((r) => r.data);
export const login = (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data);
export const getMe = () => api.get("/auth/me").then((r) => r.data);
export const detectImage = (blob, name = "image.jpg") => {
  const fd = new FormData();
  fd.append("image", blob, name);
  return api.post("/detect", fd, { timeout: 60000 }).then((r) => r.data);
};
export const getHazards = (params) => api.get("/hazards/map", { params }).then((r) => r.data);
export const getAnalytics = (params) => api.get("/analytics", { params }).then((r) => r.data);
export const listReports = (params) => api.get("/reports", { params }).then((r) => r.data);
export const getReport = (id) => api.get(`/reports/${id}`).then((r) => r.data);
export const updateReport = (id, body) => api.patch(`/reports/${id}`, body).then((r) => r.data);
export const getLogs = (params) => api.get("/maintenance/logs", { params }).then((r) => r.data);
export const unlinkDuplicate = (groupId, incidentId) =>
  api.delete(`/groups/${groupId}/members/${incidentId}`).then((r) => r.data);
export const getModelMetrics = () => api.get("/model/metrics").then((r) => r.data);
export const getReportStatuses = (ids) =>
  api.get("/reports/status", { params: { ids: ids.join(",") } }).then((r) => r.data);

export default api;
