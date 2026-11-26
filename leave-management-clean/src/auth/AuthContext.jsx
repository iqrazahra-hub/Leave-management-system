import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearTokens, getTokens, setTokens } from "../lib/api.js";
import { normalize } from "../data/users.js";

/**
 * Who is signed in, using the backend:
 *  login            POST /auth/login, saves the tokens, then loads the profile with GET /auth/me
 *  on page reload   if tokens exist, GET /auth/me again (the user stays signed in)
 *  logout           forgets the tokens
 *  changePassword   POST /auth/change-password
 * "loading" is true only while the saved session is being checked, so screens don't flash the login page.
 */
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!getTokens().access);

  const loadMe = useCallback(async () => {
    const d = await api.get("/auth/me");
    const u = normalize(d.user.employee, d.user);
    setUser(u);
    return u;
  }, []);

  useEffect(() => {
    if (!getTokens().access) return;
    loadMe().catch(() => { clearTokens(); setUser(null); }).finally(() => setLoading(false));
  }, [loadMe]);

  useEffect(() => {
    const out = () => setUser(null);
    const must = () => setUser((u) => (u ? { ...u, mustChangePassword: true } : u));
    window.addEventListener("lms:logout", out);
    window.addEventListener("lms:must-change", must);
    return () => { window.removeEventListener("lms:logout", out); window.removeEventListener("lms:must-change", must); };
  }, []);

  async function login(email, password, remember) {
    const d = await api.post("/auth/login", { email, password, rememberMe: !!remember }, { auth: false });
    setTokens(d.accessToken, d.refreshToken, remember);
    try { return await loadMe(); } catch (e) { clearTokens(); throw e; }
  }
  function logout() { clearTokens(); setUser(null); }
  async function changePassword(currentPassword, newPassword) {
    await api.post("/auth/change-password", { currentPassword, newPassword });
    return loadMe(); // mustChangePassword is now false
  }

  const value = { user, role: user?.role ?? null, name: user?.name ?? "", loading, login, logout, changePassword, refresh: loadMe };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
