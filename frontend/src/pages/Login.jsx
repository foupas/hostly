import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, formatApiError } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@hospitality.app");
  const [password, setPassword] = useState("admin123");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      await login(email, password);
      nav("/dashboard");
    } catch (e) {
      setErr(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  function startGoogle() {
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F8F9FA]">
      <div className="hidden lg:flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://static.prod-images.emergentagent.com/jobs/a15ee27e-464b-4343-bd1e-a12876c8cfd5/images/57007a14ad750e2ff9528f75b3aafeca9c680496f513aeb0c6b189f0a6392f6d.png"
            alt=""
            className="h-full w-full object-cover opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/40 to-[#0369A1]/60" />
        </div>
        <div className="relative text-white max-w-md p-10">
          <div className="text-sm uppercase tracking-[0.2em] opacity-80">Hostly · AI Employee</div>
          <h2 className="mt-4 text-4xl font-bold leading-tight">Your 24/7 reservations teammate.</h2>
          <p className="mt-4 text-white/80">Answer guests, capture leads, send pre-arrival info — across every property you operate.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-soft">
          <Link to="/" className="text-xs text-slate-500 hover:text-slate-900">← Back home</Link>
          <h1 className="text-2xl font-bold tracking-tight mt-3">Log in</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome back to your hospitality control room.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <Label>Email</Label>
              <Input data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </div>
            <div>
              <Label>Password</Label>
              <Input data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
            </div>
            {err && <div data-testid="login-error" className="text-sm text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{err}</div>}
            <Button data-testid="login-submit" type="submit" disabled={loading} className="w-full bg-[#0369A1] hover:bg-[#0284C7] text-white">
              {loading ? "Signing in…" : "Log in"}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
            <div className="relative text-center text-xs uppercase tracking-wider text-slate-400 bg-white px-3 w-fit mx-auto">or</div>
          </div>

          <Button
            data-testid="login-google"
            variant="outline"
            onClick={startGoogle}
            className="w-full border-slate-200 hover:bg-slate-50"
          >
            <svg className="h-4 w-4 mr-2" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12 c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24 s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
              <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039 l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
              <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36 c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
              <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571 c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
            </svg>
            Continue with Google
          </Button>

          <div className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link to="/register" data-testid="go-to-register" className="text-[#0369A1] font-medium hover:underline">Create one</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
