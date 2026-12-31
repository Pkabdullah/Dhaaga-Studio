import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("dhaaga_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN || "https://dhaaga-studio-production.up.railway.app";

export function resolveImageUrl(path?: string): string {
  if (!path) return "";
  const localUploadMatch = path.match(/^https?:\/\/localhost(?::\d+)?(\/uploads\/.*)$/i);
  if (localUploadMatch) {
    return `${API_ORIGIN}${localUploadMatch[1]}`;
  }
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default api;