// MINADICTION — Firebase-backed Auth context.
// Replaces the JWT + email/password model with Firebase Authentication
// (Google Sign-In only). All consumers use `useAuth()` to read the
// currently signed-in user; nothing else changes.
//
// `user` shape:
//   null      → still resolving auth state (loading)
//   false     → not signed in
//   { id, email, username, photoURL } → signed in (id === Firebase uid)
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuth, signInGoogle, signOutGoogle } from "../lib/firebase";
import { ensureUserProfile } from "../lib/firestoreStore";

const AuthContext = createContext(null);

function toAppUser(fbUser) {
  if (!fbUser) return false;
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    email: fbUser.email || "",
    username: fbUser.displayName || (fbUser.email ? fbUser.email.split("@")[0] : "Miner"),
    photoURL: fbUser.photoURL || "",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuth(async (fbUser) => {
      if (fbUser) {
        // First-login profile bootstrap (idempotent — merges defaults if doc exists).
        try { await ensureUserProfile(fbUser); } catch (_) {}
        setUser(toAppUser(fbUser));
      } else {
        setUser(false);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async () => {
    try {
      const fbUser = await signInGoogle();
      // Profile + setUser will be set by onAuth listener — we just resolve here.
      return { ok: true, user: toAppUser(fbUser) };
    } catch (e) {
      return { ok: false, error: e?.message || "Google Sign-In failed" };
    }
  };

  const logout = async () => {
    try { await signOutGoogle(); } catch (_) {}
    setUser(false);
  };

  // Memoise the context value so consumers don't re-render when the parent
  // re-renders. `login`/`logout` are stable closures (no deps), so the value
  // only changes when `user` or `loading` actually change.
  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
