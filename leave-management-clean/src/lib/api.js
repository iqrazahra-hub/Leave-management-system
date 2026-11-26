// The only place that talks to the backend. Every screen calls api.get / api.post / ... and gets back
// the "data" part of { success, message, data }. Errors become an ApiError with a friendly message.
//
//  - Base address comes from .env (VITE_API_URL), so it can change without touching code.
//  - Adds "Authorization: Bearer <accessToken>" to every protected call.
//  - If the access token expired (401) it uses the refresh token once, then retries the same call.
//  - If the backend says MUST_CHANGE_PASSWORD (403) it tells the app, which sends the user to Change password.
const BASE = (import.meta.env.VITE_API_URL || "https://leave-management-system-api.vercel.app/api/v1").replace(/\/$/, "");
const ACCESS = "lms_access", REFRESH = "lms_refresh";

export class ApiError extends Error {
  constructor(message, status = 0, code = null, errors = null) { super(message); this.status = status; this.code = code; this.errors = errors; }
  // Validation errors (422) as { fieldName: message }
  get fields() { return Object.fromEntries((this.errors || []).map((e) => [e.field, e.message])); }
}

// "Keep me signed in" -> localStorage (30-day refresh token). Otherwise sessionStorage (closes with the tab).
export const getTokens = () => ({
  access: localStorage.getItem(ACCESS) || sessionStorage.getItem(ACCESS),
  refresh: localStorage.getItem(REFRESH) || sessionStorage.getItem(REFRESH),
});
export function setTokens(access, refresh, remember) {
  clearTokens();
  const s = remember ? localStorage : sessionStorage;
  s.setItem(ACCESS, access); s.setItem(REFRESH, refresh);
}
export function clearTokens() { for (const s of [localStorage, sessionStorage]) { s.removeItem(ACCESS); s.removeItem(REFRESH); } }
function updateAccess(access) { (localStorage.getItem(REFRESH) ? localStorage : sessionStorage).setItem(ACCESS, access); }

let refreshing = null; // many calls may fail at once; refresh only one time
function refreshAccess() {
  refreshing ||= fetch(`${BASE}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: getTokens().refresh }) })
    .then(async (r) => { const j = await r.json().catch(() => null); if (!r.ok || !j?.success) throw new Error("expired"); updateAccess(j.data.accessToken); })
    .finally(() => { refreshing = null; });
  return refreshing;
}
const signOut = () => { clearTokens(); window.dispatchEvent(new Event("lms:logout")); };

async function request(method, path, body, { auth = true } = {}) {
  const run = () => fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(auth && getTokens().access ? { Authorization: `Bearer ${getTokens().access}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let res;
  try { res = await run(); } catch { throw new ApiError("Can’t reach the server. Check your internet connection and try again."); }

  if (res.status === 401 && auth) {
    if (!getTokens().refresh) { signOut(); throw new ApiError("Please sign in again.", 401); }
    try { await refreshAccess(); res = await run(); }
    catch { signOut(); throw new ApiError("Your session expired. Please sign in again.", 401); }
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    if (res.status === 403 && json?.code === "MUST_CHANGE_PASSWORD") window.dispatchEvent(new Event("lms:must-change"));
    throw new ApiError(json?.message || `Something went wrong (${res.status}).`, res.status, json?.code, json?.data?.errors);
  }
  return json?.data ?? null;
}

export const api = {
  get: (path, opts) => request("GET", path, undefined, opts),
  post: (path, body, opts) => request("POST", path, body, opts),
  patch: (path, body, opts) => request("PATCH", path, body, opts),
  del: (path, opts) => request("DELETE", path, undefined, opts),
};
