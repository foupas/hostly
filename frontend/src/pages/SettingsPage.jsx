import { useEffect, useState } from "react";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function SettingsPage() {
  const { user } = useAuth();
  const [org, setOrg] = useState(null);
  useEffect(() => { api.get("/orgs/me").then(({ data }) => setOrg(data)).catch(() => {}); }, []);
  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-8 py-10 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
          <div className="font-semibold">Workspace</div>
          <div className="text-sm text-slate-500 mt-1">{org?.name || "—"}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
          <div className="font-semibold">Your account</div>
          <div className="text-sm text-slate-500 mt-1">{user?.name} ({user?.email})</div>
          <div className="text-xs text-slate-400 mt-0.5">Role: {user?.role} · Auth: {user?.auth_provider}</div>
        </div>
      </div>
    </DashboardLayout>
  );
}
