import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { ScatteredMinerals } from "../components/ScatteredMinerals";
import { MinadictionTitle } from "../components/MinadictionTitle";
import { t as tr, useLocale } from "../lib/i18n";
import { toast } from "sonner";

export default function Login() {
  useLocale();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/play" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await login(email, password);
    setBusy(false);
    if (res.ok) {
      toast.success(tr("auth.welcome_back"));
      navigate("/play");
    } else {
      toast.error(res.error || tr("auth.login_failed"));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center auth-bg p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-black/55" />
      <ScatteredMinerals />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md border border-amber-300/30 bg-black/75 backdrop-blur-md p-10 space-y-6 panel-glow"
        data-testid="login-form"
      >
        <div className="space-y-2">
          <MinadictionTitle />
          <p className="text-amber-200/70 font-mono text-[11px] tracking-widest mt-2 text-center">{tr("auth.login_subtitle")}</p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs uppercase tracking-widest text-white/50 font-mono">{tr("auth.email")}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-black/60 border border-white/20 text-white font-mono focus:outline-none focus:border-amber-300"
              data-testid="login-email"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-white/50 font-mono">{tr("auth.password")}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-black/60 border border-white/20 text-white font-mono focus:outline-none focus:border-amber-300"
              data-testid="login-password"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 bg-amber-300 text-black font-display font-bold uppercase tracking-widest hover:bg-amber-200 transition-colors disabled:opacity-50"
          data-testid="login-submit"
        >
          {busy ? tr("auth.connecting") : tr("auth.descend")}
        </button>
        <p className="text-center text-sm text-white/60 font-mono">
          {tr("auth.new_miner")}{" "}
          <Link to="/register" className="text-amber-300 hover:underline" data-testid="login-register-link">{tr("auth.register_here")}</Link>
        </p>
        <p className="text-center text-[10px] text-white/35 font-mono">
          <Link to="/privacy" className="hover:text-amber-300/70 underline-offset-2 hover:underline" data-testid="login-privacy-link">
            {tr("auth.privacy_policy")}
          </Link>
        </p>
      </form>
    </div>
  );
}
