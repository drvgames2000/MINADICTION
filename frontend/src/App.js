import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import LoginGoogle from "@/pages/LoginGoogle";
import Game from "@/pages/Game";
import Privacy from "@/pages/Privacy";
import { Toaster } from "sonner";

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center font-mono">Loading…</div>;
  return <Navigate to={user ? "/play" : "/login"} replace />;
}

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Root />} />
            <Route path="/login" element={<LoginGoogle />} />
            <Route path="/play" element={<Game />} />
            <Route path="/privacy" element={<Privacy />} />
            {/* Legacy routes redirect to the unified Google login */}
            <Route path="/register" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster theme="dark" position="bottom-center" toastOptions={{
          style: { background: "rgba(0,0,0,0.85)", border: "1px solid rgba(255,255,255,0.1)", color: "white", fontFamily: "JetBrains Mono, monospace" }
        }} />
      </AuthProvider>
    </div>
  );
}

export default App;
