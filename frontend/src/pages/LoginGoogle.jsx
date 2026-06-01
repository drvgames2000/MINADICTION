// MINADICTION — Google-only Login screen. Single button "Iniciar sesión con
// Google" → fires Firebase Auth (popup on web, native picker on Capacitor).
import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLocale, t as tr } from "../lib/i18n";
import { toast } from "sonner";

export default function LoginGoogle() {
  useLocale();
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [busy, setBusy] = useState(false);

  // Already signed in → straight to the game
  if (user && user !== false) return <Navigate to="/play" replace />;

  const onGoogle = async () => {
    if (busy) return;
    setBusy(true);
    const r = await login();
    setBusy(false);
    if (!r.ok) {
      toast.error(r.error || "Sign-In failed");
      return;
    }
    navigate("/play", { replace: true });
  };

  return (
    <div className="min-h-screen bg-stone-950 text-white relative overflow-hidden flex items-center justify-center px-4"
         style={{
           backgroundImage: "radial-gradient(ellipse at 50% 10%, rgba(252,211,77,0.10) 0%, transparent 50%), radial-gradient(ellipse at 30% 90%, rgba(168,85,247,0.10) 0%, transparent 55%)",
         }}>
      {/* Subtle grain overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-30"
           style={{
             backgroundImage: "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22><filter id=%22n%22><feTurbulence baseFrequency=%221.2%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22 opacity=%220.4%22/></svg>')",
           }} />
      <main className="relative w-full max-w-sm flex flex-col items-center gap-7" data-testid="login-google-screen">
        {/* Brand */}
        <div className="text-center">
          <p className="font-mono text-[10px] tracking-[0.6em] text-amber-300/80 mb-1">MINING ADDICTION</p>
          <h1 className="font-display font-black text-5xl tracking-tight text-amber-300 leading-none">MINADICTION</h1>
          <div className="mt-2 mx-auto w-12 h-px bg-amber-300/40" />
          <p className="font-mono text-[10px] text-white/45 mt-3 max-w-xs tracking-wider">
            {tr("login.subtitle")}
          </p>
        </div>

        {/* Google Sign-In button */}
        <button
          onClick={onGoogle}
          disabled={busy}
          className={`w-full py-3 px-4 flex items-center justify-center gap-3 border-2 transition-all
            ${busy
              ? "border-white/15 bg-black/40 text-white/50 cursor-wait"
              : "border-amber-300 bg-amber-300 text-black hover:bg-amber-200 active:scale-[0.98]"}`}
          data-testid="google-signin-btn"
        >
          {/* Google logo */}
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.1l6.6 4.8C14.6 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8 6.3 14.1z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35 26.7 36 24 36c-5.2 0-9.7-3.3-11.3-8L6 32.6C9.3 39.5 16.1 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.6l6.2 5.2C40.7 35.6 44 30.3 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          <span className="font-display font-black text-sm tracking-widest uppercase">
            {busy ? tr("login.busy") : tr("login.with_google")}
          </span>
        </button>

        <p className="font-mono text-[9px] text-white/35 text-center leading-relaxed max-w-xs">
          {tr("login.legal_pre")} <a href="/privacy" className="text-amber-300/80 hover:text-amber-200 underline">{tr("login.privacy")}</a>.
        </p>
      </main>
    </div>
  );
}
