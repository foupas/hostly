import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function AuthCallback() {
  const { googleSession } = useAuth();
  const nav = useNavigate();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const hash = window.location.hash || "";
    const m = hash.match(/session_id=([^&]+)/);
    if (!m) { nav("/login"); return; }
    const sessionId = decodeURIComponent(m[1]);
    (async () => {
      try {
        await googleSession(sessionId);
        // Clean the hash and go to dashboard
        window.history.replaceState(null, "", window.location.pathname);
        nav("/dashboard");
      } catch {
        nav("/login");
      }
    })();
  }, [googleSession, nav]);

  return (
    <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
      Signing you in…
    </div>
  );
}
