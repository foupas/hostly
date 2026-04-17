import { useEffect, useState } from "react";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { toast } from "sonner";

const STATUSES = ["new", "hot", "pending_follow_up", "contacted", "confirmed", "closed"];
const STATUS_COLORS = {
  new: "bg-[#DBEAFE] text-[#1E40AF]",
  hot: "bg-[#FEE2E2] text-[#991B1B]",
  pending_follow_up: "bg-[#FEF3C7] text-[#92400E]",
  contacted: "bg-[#E0E7FF] text-[#3730A3]",
  confirmed: "bg-[#DCFCE7] text-[#166534]",
  closed: "bg-slate-100 text-slate-600",
};

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [props, setProps] = useState({});

  async function load() {
    const [{ data: ls }, { data: ps }] = await Promise.all([api.get("/leads/all"), api.get("/properties")]);
    setLeads(ls);
    const map = {};
    ps.forEach((p) => { map[p.id] = p; });
    setProps(map);
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(id, status) {
    await api.patch(`/leads/${id}`, { status });
    toast.success("Lead updated");
    load();
  }

  function exportCsv() {
    const rows = [
      ["Name", "Email", "Phone", "Property", "Check-in", "Check-out", "Guests", "Status", "Created"].join(","),
      ...leads.map((l) => [
        l.name || "", l.email || "", l.phone || "", props[l.property_id]?.name || "",
        l.check_in || "", l.check_out || "", l.guests || "", l.status, l.created_at,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "leads.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-8 py-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
            <p className="text-sm text-slate-500 mt-1">Booking inquiries captured by your AI employee.</p>
          </div>
          <button data-testid="export-csv" onClick={exportCsv} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Export CSV</button>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-soft">
          <table className="w-full text-sm" data-testid="leads-table">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="text-left px-5 py-3">Guest</th>
                <th className="text-left px-5 py-3">Property</th>
                <th className="text-left px-5 py-3">Dates</th>
                <th className="text-left px-5 py-3">Guests</th>
                <th className="text-left px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{l.name || "Anonymous"}</div>
                    <div className="text-xs text-slate-500">{l.email || l.phone}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{props[l.property_id]?.name || "—"}</td>
                  <td className="px-5 py-3 text-slate-600">{l.check_in || "—"} → {l.check_out || "—"}</td>
                  <td className="px-5 py-3 text-slate-600">{l.guests ?? "—"}</td>
                  <td className="px-5 py-3">
                    <Select value={l.status} onValueChange={(v) => updateStatus(l.id, v)}>
                      <SelectTrigger data-testid={`lead-status-${l.id}`} className={`w-44 ${STATUS_COLORS[l.status] || ""}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-slate-400">No leads yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
