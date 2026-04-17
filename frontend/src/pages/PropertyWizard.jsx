import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ImageUpload from "@/components/ImageUpload";
import { Check, ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { toast } from "sonner";

const STEPS = [
  "Basics", "Branding", "Policies", "Amenities", "FAQ", "AI", "Publish",
];

export default function PropertyWizard() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [step, setStep] = useState(0);
  const nav = useNavigate();

  useEffect(() => { api.get(`/properties/${id}`).then(({ data }) => { setP(data); setStep(Math.min(Math.max(data.wizard_step || 1, 1), STEPS.length) - 1); }); }, [id]);

  async function savePatch(patch) {
    const { data } = await api.patch(`/properties/${id}`, { ...patch, wizard_step: step + 1 });
    setP(data);
  }

  if (!p) return <DashboardLayout><div className="p-10 text-slate-500 text-sm">Loading…</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-8 py-12">
        <Link to="/dashboard/properties" className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 mb-6">
          <ArrowLeft className="h-3 w-3" /> Exit wizard
        </Link>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            {STEPS.map((_, i) => (
              <div key={i} className={`step-dot ${i < step ? "done" : ""} ${i === step ? "active" : ""}`} />
            ))}
          </div>
          <div className="text-xs uppercase tracking-wider text-slate-400">Step {step + 1} of {STEPS.length}</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{STEPS[step]}</h1>
          <p className="text-sm text-slate-500 mt-1">Set up <span className="font-medium text-slate-700">{p.name}</span> — you can edit everything later.</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-soft min-h-[360px]">
          {step === 0 && <StepBasics p={p} onSave={savePatch} />}
          {step === 1 && <StepBranding p={p} onSave={savePatch} />}
          {step === 2 && <StepPolicies p={p} onSave={savePatch} />}
          {step === 3 && <StepAmenities p={p} onSave={savePatch} />}
          {step === 4 && <StepFaq propertyId={id} />}
          {step === 5 && <StepAI p={p} onSave={savePatch} />}
          {step === 6 && <StepPublish p={p} onPublish={async () => { await savePatch({ status: "published" }); toast.success("Published!"); nav(`/dashboard/properties/${id}`); }} />}
        </div>

        <div className="mt-6 flex justify-between">
          <Button data-testid="wizard-back" variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button data-testid="wizard-next" onClick={() => setStep(step + 1)} className="bg-[#0369A1] hover:bg-[#0284C7] text-white">
              Next <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          ) : null}
        </div>
      </div>
    </DashboardLayout>
  );
}

function StepBasics({ p, onSave }) {
  const [f, setF] = useState({ name: p.name, short_description: p.short_description, full_description: p.full_description, contact: { ...p.contact } });
  return (
    <div className="space-y-4">
      <div><Label>Name</Label><Input data-testid="wiz-name" value={f.name} onChange={(e) => setF({...f, name: e.target.value})} /></div>
      <div><Label>Short description</Label><Input value={f.short_description} onChange={(e) => setF({...f, short_description: e.target.value})} /></div>
      <div><Label>Full description</Label><Textarea rows={4} value={f.full_description} onChange={(e) => setF({...f, full_description: e.target.value})} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Phone</Label><Input value={f.contact.phone} onChange={(e) => setF({...f, contact: {...f.contact, phone: e.target.value}})} /></div>
        <div><Label>Email</Label><Input value={f.contact.email} onChange={(e) => setF({...f, contact: {...f.contact, email: e.target.value}})} /></div>
        <div className="col-span-2"><Label>Address</Label><Input value={f.contact.address} onChange={(e) => setF({...f, contact: {...f.contact, address: e.target.value}})} /></div>
      </div>
      <div className="flex justify-end"><Button onClick={() => onSave(f)} variant="outline">Save draft</Button></div>
    </div>
  );
}
function StepBranding({ p, onSave }) {
  const [logo, setLogo] = useState(p.logo_url || "");
  const [hero, setHero] = useState(p.hero_url || "");
  return (
    <div className="space-y-4">
      <div><Label>Logo</Label><ImageUpload value={logo} onChange={setLogo} /></div>
      <div><Label>Hero image</Label><ImageUpload value={hero} onChange={setHero} /></div>
      <div className="flex justify-end"><Button onClick={() => onSave({ logo_url: logo, hero_url: hero })} variant="outline">Save draft</Button></div>
    </div>
  );
}
function StepPolicies({ p, onSave }) {
  const [pol, setPol] = useState({ ...p.policies });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Check-in time</Label><Input value={pol.check_in_time || ""} onChange={(e) => setPol({...pol, check_in_time: e.target.value})} /></div>
        <div><Label>Check-out time</Label><Input value={pol.check_out_time || ""} onChange={(e) => setPol({...pol, check_out_time: e.target.value})} /></div>
      </div>
      <div><Label>Cancellation policy</Label><Textarea rows={2} value={pol.cancellation_policy || ""} onChange={(e) => setPol({...pol, cancellation_policy: e.target.value})} /></div>
      <div><Label>Wi-Fi</Label><Input value={pol.wifi || ""} onChange={(e) => setPol({...pol, wifi: e.target.value})} /></div>
      <div><Label>Parking</Label><Input value={pol.parking || ""} onChange={(e) => setPol({...pol, parking: e.target.value})} /></div>
      <div className="flex justify-end"><Button onClick={() => onSave({ policies: pol })} variant="outline">Save draft</Button></div>
    </div>
  );
}
function StepAmenities({ p, onSave }) {
  const [text, setText] = useState((p.amenities || []).join(", "));
  return (
    <div className="space-y-4">
      <div><Label>Amenities (comma-separated)</Label><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div className="flex justify-end"><Button onClick={() => onSave({ amenities: text.split(",").map(s => s.trim()).filter(Boolean) })} variant="outline">Save draft</Button></div>
    </div>
  );
}
function StepFaq({ propertyId }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState(""); const [a, setA] = useState("");
  async function load() { const { data } = await api.get(`/properties/${propertyId}/faqs`); setItems(data); }
  useEffect(() => { load(); }, [propertyId]);
  async function add() { if (!q.trim() || !a.trim()) return; await api.post(`/properties/${propertyId}/faqs`, { question: q, answer: a, category: "general", language: "en" }); setQ(""); setA(""); load(); }
  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-500">Starter FAQ from your template — add more anytime.</div>
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {items.map((it) => (
          <div key={it.id} className="rounded-lg border border-slate-200 p-3 text-sm">
            <div className="font-medium text-slate-900">{it.question}</div>
            <div className="text-slate-500 mt-1">{it.answer}</div>
          </div>
        ))}
        {items.length === 0 && <div className="text-sm text-slate-400">No FAQ yet.</div>}
      </div>
      <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-2">
        <Input placeholder="Question" value={q} onChange={(e) => setQ(e.target.value)} />
        <Input placeholder="Answer" value={a} onChange={(e) => setA(e.target.value)} />
        <div className="flex justify-end"><Button variant="outline" onClick={add}>Add FAQ</Button></div>
      </div>
    </div>
  );
}
function StepAI({ p, onSave }) {
  const [ai, setAi] = useState({ tone: p.ai?.tone || "", mode: p.ai?.mode || "auto" });
  return (
    <div className="space-y-4">
      <div><Label>Tone of voice</Label><Input value={ai.tone} onChange={(e) => setAi({...ai, tone: e.target.value})} placeholder="e.g. warm, relaxed, concierge-style" /></div>
      <div><Label>Reply mode</Label>
        <select className="w-full mt-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm" value={ai.mode} onChange={(e) => setAi({...ai, mode: e.target.value})}>
          <option value="auto">Fully automatic</option>
          <option value="draft">Draft only (human sends)</option>
          <option value="manual">Manual (no AI replies)</option>
        </select>
      </div>
      <div className="flex justify-end"><Button onClick={() => onSave({ ai: { ...p.ai, ...ai } })} variant="outline">Save draft</Button></div>
    </div>
  );
}
function StepPublish({ p, onPublish }) {
  return (
    <div className="text-center py-6">
      <div className="h-14 w-14 rounded-2xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center mx-auto mb-4">
        <Rocket className="h-7 w-7" />
      </div>
      <h3 className="text-xl font-bold">Ready to publish</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">Your AI employee will start answering guest messages for this property as soon as you publish.</p>
      <Button data-testid="wiz-publish" onClick={onPublish} className="mt-6 bg-[#0F766E] hover:bg-[#0D9488] text-white">
        <Check className="h-4 w-4 mr-1" /> Publish property
      </Button>
    </div>
  );
}
