import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1";
const ASSET_URL = process.env.NEXT_PUBLIC_ASSET_URL || "https://dhaaga-studio-production.up.railway.app";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export function resolveImageUrl(path?: string): string {
  if (!path) return "";
  const localUploadMatch = path.match(/^https?:\/\/localhost(?::\d+)?(\/uploads\/.*)$/i);
  if (localUploadMatch) {
    return `${ASSET_URL}${localUploadMatch[1]}`;
  }
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  return `${ASSET_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default api;