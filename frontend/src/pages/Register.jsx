import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, formatApiError } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", org_name: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      await register(form);
      nav("/dashboard");
    } catch (e) {
      setErr(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8F9FA]">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-soft">
        <Link to="/" className="text-xs text-slate-500 hover:text-slate-900">← Back home</Link>
        <h1 className="text-2xl font-bold tracking-tight mt-3">Create your workspace</h1>
        <p className="text-sm text-slate-500 mt-1">Start managing properties with your AI employee.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label>Your name</Label>
            <Input data-testid="reg-name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required />
          </div>
          <div>
            <Label>Organization name (optional)</Label>
            <Input data-testid="reg-org" value={form.org_name} onChange={(e) => setForm({...form, org_name: e.target.value})} placeholder="e.g. Azure Stays Group" />
          </div>
          <div>
            <Label>Email</Label>
            <Input data-testid="reg-email" type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} required />
          </div>
          <div>
            <Label>Password</Label>
            <Input data-testid="reg-password" type="password" minLength={6} value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} required />
          </div>
          {err && <div data-testid="reg-error" className="text-sm text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{err}</div>}
          <Button data-testid="reg-submit" type="submit" disabled={loading} className="w-full bg-[#0369A1] hover:bg-[#0284C7] text-white">
            {loading ? "Creating…" : "Create account"}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="text-[#0369A1] font-medium hover:underline">Log in</Link>
        </div>
      </div>
    </div>
  );
}
