import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";

export default function WidgetPicker() {
  const [props, setProps] = useState([]);
  const nav = useNavigate();

  useEffect(() => {
    // This is a public demo list — we just query properties endpoint (requires auth)
    // If not authenticated, fall back to known seed slugs.
    api.get("/properties").then(({ data }) => setProps(data)).catch(() => setProps([]));
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-soft">
        <h1 className="text-2xl font-bold tracking-tight">Try the chat widget</h1>
        <p className="text-sm text-slate-500 mt-1">Pick one of your properties to preview its public AI chat widget.</p>

        <div className="mt-6 grid sm:grid-cols-1 gap-3">
          {props.map((p) => (
            <button
              key={p.id}
              onClick={() => nav(`/chat/${p.slug}`)}
              data-testid={`demo-pick-${p.slug}`}
              className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-[#0369A1] hover:bg-[#E0F2FE]/40 text-left transition-colors"
            >
              <div>
                <div className="font-semibold text-slate-900">{p.name}</div>
                <div className="text-xs text-slate-500">/{p.slug}</div>
              </div>
              <MessageCircle className="h-5 w-5 text-[#0369A1]" />
            </button>
          ))}
          {props.length === 0 && (
            <div className="text-sm text-slate-500">
              No properties available. <Link to="/login" className="text-[#0369A1] hover:underline">Log in</Link> to see your properties.
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link to="/"><Button variant="outline">← Back</Button></Link>
        </div>
      </div>
    </div>
  );
}
