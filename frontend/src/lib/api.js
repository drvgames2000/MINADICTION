// MINADICTION — Axios wrapper that attaches the current Firebase ID token to
// every backend request. The backend verifies the token against Google's
// public JWKS and uses the `sub` (Firebase uid) as the user identifier.
//
// We grab the token on each request (Firebase auto-refreshes it under the
// hood, so calling getIdToken() is cheap when the cache is fresh).
import axios from "axios";
import { auth } from "./firebase";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use(async (config) => {
  try {
    const u = auth.currentUser;
    if (u) {
      const token = await u.getIdToken(/* forceRefresh */ false);
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (_) { /* unauthenticated request — backend will return 401 */ }
  return config;
});

export function formatErr(detail) {
  if (detail == null) return "Something went wrong.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => (e?.msg ? e.msg : JSON.stringify(e))).join(" ");
  if (detail?.msg) return detail.msg;
  return String(detail);
}
