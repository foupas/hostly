import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Building2, Inbox, Users, Settings, LogOut, Sparkles, Plus, FileJson
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/properties", label: "Properties", icon: Building2 },
  { to: "/dashboard/inbox", label: "Inbox", icon: Inbox },
  { to: "/dashboard/leads", label: "Leads", icon: Users },
  { to: "/dashboard/ai", label: "AI Employee", icon: Sparkles },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <aside
      data-testid="app-sidebar"
      className="w-64 shrink-0 border-r border-slate-200 bg-white h-screen sticky top-0 flex flex-col"
    >
      <div className="px-6 py-6 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-[#0369A1] text-white flex items-center justify-center font-bold">
            H
          </div>
          <div>
            <div className="font-bold tracking-tight text-slate-900">Hostly</div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">AI Employee</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[#E0F2FE] text-[#0369A1]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 pb-3">
        <Button
          data-testid="sidebar-new-property"
          onClick={() => nav("/dashboard/properties/new")}
          className="w-full bg-[#0369A1] hover:bg-[#0284C7] text-white rounded-lg"
        >
          <Plus className="h-4 w-4 mr-1.5" /> New Property
        </Button>
      </div>

      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-medium">
            {user?.name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-slate-900 truncate" data-testid="sidebar-user-name">
              {user?.name}
            </div>
            <div className="text-xs text-slate-500 truncate">{user?.email}</div>
          </div>
          <button
            data-testid="sidebar-logout"
            onClick={async () => { await logout(); nav("/login"); }}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-50"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
