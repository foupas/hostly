import { useEffect, useState } from "react";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Building2, Inbox, Users, Flame, AlertTriangle, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";

export default function DashboardHome() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/analytics/overview").then(({ data }) => setData(data)).catch(() => setData({}));
  }, []);

  const stats = [
    { label: "Properties", value: data?.total_properties ?? "—", icon: Building2, color: "bg-[#E0F2FE] text-[#0369A1]" },
    { label: "Active conversations", value: data?.total_conversations ?? "—", icon: Inbox, color: "bg-[#CCFBF1] text-[#0F766E]" },
    { label: "Total leads", value: data?.total_leads ?? "—", icon: Users, color: "bg-[#FEF3C7] text-[#92400E]" },
    { label: "Hot leads", value: data?.hot_leads ?? "—", icon: Flame, color: "bg-[#FEE2E2] text-[#991B1B]" },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-8 py-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Overview</h1>
            <p className="text-sm text-slate-500 mt-1">Snapshot across all your properties.</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-soft" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
              <div className={`h-9 w-9 rounded-lg ${color} flex items-center justify-center mb-3`}>
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{value}</div>
              <div className="text-xs uppercase tracking-wider text-slate-400 mt-1">{label}</div>
            </div>
          ))}
        </div>

        {data?.needs_review > 0 && (
          <div className="mt-6 rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            <div className="flex-1 text-sm text-amber-900">
              <span className="font-semibold">{data.needs_review} conversation(s)</span> need human review.
            </div>
            <Link to="/dashboard/inbox" className="text-sm font-semibold text-amber-900 hover:underline">Open inbox →</Link>
          </div>
        )}

        <div className="mt-10">
          <h2 className="text-lg font-semibold tracking-tight mb-4">By property</h2>
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-soft">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Property</th>
                  <th className="text-left px-5 py-3">Conversations</th>
                  <th className="text-left px-5 py-3">Leads</th>
                  <th className="text-left px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {(data?.by_property || []).map((p) => (
                  <tr key={p.property_id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-5 py-3 font-medium text-slate-900">{p.name}</td>
                    <td className="px-5 py-3 text-slate-600">{p.conversations}</td>
                    <td className="px-5 py-3 text-slate-600">{p.leads}</td>
                    <td className="px-5 py-3 text-right">
                      <Link to={`/dashboard/properties/${p.property_id}`} className="text-[#0369A1] hover:underline text-xs font-semibold">
                        Manage →
                      </Link>
                    </td>
                  </tr>
                ))}
                {(!data?.by_property || data.by_property.length === 0) && (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-400">No properties yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
