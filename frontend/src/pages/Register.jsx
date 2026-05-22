import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { ScatteredMinerals } from "../components/ScatteredMinerals";
import { MinadictionTitle } from "../components/MinadictionTitle";
import { toast } from "sonner";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/play" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await register(email, password, username);
    setBusy(false);
    if (res.ok) {
      toast.success("Mine claimed. Welcome.");
      navigate("/play");
    } else {
      toast.error(res.error || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center auth-bg p-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-black/55" />
      <ScatteredMinerals />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md border border-amber-300/30 bg-black/75 backdrop-blur-md p-10 space-y-6 panel-glow"
        data-testid="register-form"
      >
        <div className="space-y-2">
          <MinadictionTitle />
          <p className="text-amber-200/70 font-mono text-[11px] tracking-widest mt-2 text-center">CLAIM YOUR OWN MINE</p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs uppercase tracking-widest text-white/50 font-mono">Username</label>
            <input
              required
              minLength={2}
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-black/60 border border-white/20 text-white font-mono focus:outline-none focus:border-amber-300"
              data-testid="register-username"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-white/50 font-mono">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-black/60 border border-white/20 text-white font-mono focus:outline-none focus:border-amber-300"
              data-testid="register-email"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-white/50 font-mono">Password</label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-black/60 border border-white/20 text-white font-mono focus:outline-none focus:border-amber-300"
              data-testid="register-password"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 bg-amber-300 text-black font-display font-bold uppercase tracking-widest hover:bg-amber-200 transition-colors disabled:opacity-50"
          data-testid="register-submit"
        >
          {busy ? "Forging…" : "Begin Excavation"}
        </button>
        <p className="text-center text-sm text-white/60 font-mono">
          Already mining?{" "}
          <Link to="/login" className="text-amber-300 hover:underline" data-testid="register-login-link">Sign in</Link>
        </p>
        <p className="text-center text-[10px] text-white/35 font-mono">
          Al registrarte aceptas nuestra{" "}
          <Link to="/privacy" className="hover:text-amber-300/70 underline-offset-2 hover:underline" data-testid="register-privacy-link">
            Política de privacidad
          </Link>
        </p>
      </form>
    </div>
  );
}
