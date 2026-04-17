import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Sparkles, Shield, Globe2, Workflow } from "lucide-react";
import { Link } from "react-router-dom";

export default function AISettings() {
  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto px-8 py-10">
        <h1 className="text-3xl font-bold tracking-tight">AI Employee</h1>
        <p className="text-sm text-slate-500 mt-1">How the AI works — configured per property.</p>

        <div className="mt-8 grid md:grid-cols-2 gap-5">
          {[
            { icon: Sparkles, title: "Model", text: "Claude Sonnet 4.5 via Emergent Universal Key." },
            { icon: Shield, title: "Guardrails", text: "Never confirms availability, prices or refunds without explicit policy data. Low-confidence answers escalate to humans." },
            { icon: Globe2, title: "Languages", text: "Replies in the guest's language by default. Supported languages are editable per property." },
            { icon: Workflow, title: "Modes", text: "FAQ · Booking inquiry · Pre-arrival · Escalation. Mode is detected every turn." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
              <div className="h-9 w-9 rounded-lg bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center mb-3">
                <Icon className="h-5 w-5" />
              </div>
              <div className="font-semibold text-slate-900">{title}</div>
              <div className="text-sm text-slate-500 mt-1">{text}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
          <div className="font-semibold text-slate-900">Per-property AI settings</div>
          <p className="text-sm text-slate-500 mt-1">
            Tone, modes, supported languages, escalation keywords, and pause switches live on each property.
          </p>
          <Link to="/dashboard/properties" className="inline-block mt-4 text-sm text-[#0369A1] font-semibold hover:underline">
            Go to Properties →
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
