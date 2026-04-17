import { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import ImageUpload from "@/components/ImageUpload";
import { toast } from "sonner";
import { Plus, Trash2, Save, ExternalLink, ArrowLeft } from "lucide-react";

const LANGS = [
  { code: "en", label: "English" },
  { code: "it", label: "Italian" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "nl", label: "Dutch" },
];

export default function PropertyEditor() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/properties/${id}`).then(({ data }) => setP(data));
  }, [id]);

  if (!p) return <DashboardLayout><div className="p-10 text-slate-500 text-sm">Loading…</div></DashboardLayout>;

  async function save(patch) {
    setSaving(true);
    try {
      const { data } = await api.patch(`/properties/${id}`, patch);
      setP(data);
      toast.success("Saved");
    } catch (e) {
      toast.error("Save failed");
    } finally { setSaving(false); }
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto px-8 py-10">
        <Link to="/dashboard/properties" className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 mb-4">
          <ArrowLeft className="h-3 w-3" /> All properties
        </Link>
        <div className="flex items-start justify-between mb-8 gap-4">
          <div className="min-w-0">
            <Badge className="bg-slate-100 text-slate-700 capitalize">{p.template_type?.replace("_", " ")}</Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-2">{p.name}</h1>
            <p className="text-sm text-slate-500 mt-1">/{p.slug}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/chat/${p.slug}`} target="_blank">
              <Button variant="outline"><ExternalLink className="h-4 w-4 mr-1.5" /> Try widget</Button>
            </Link>
            <Button data-testid="publish-toggle" onClick={() => save({ status: p.status === "published" ? "draft" : "published" })} className="bg-[#0F766E] hover:bg-[#0D9488] text-white">
              {p.status === "published" ? "Unpublish" : "Publish"}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="basics">
          <TabsList className="bg-slate-100 rounded-xl p-1">
            <TabsTrigger value="basics" data-testid="tab-basics">Basics</TabsTrigger>
            <TabsTrigger value="branding" data-testid="tab-branding">Branding</TabsTrigger>
            <TabsTrigger value="policies" data-testid="tab-policies">Policies</TabsTrigger>
            <TabsTrigger value="amenities" data-testid="tab-amenities">Amenities</TabsTrigger>
            <TabsTrigger value="rooms" data-testid="tab-rooms">Rooms</TabsTrigger>
            <TabsTrigger value="faqs" data-testid="tab-faqs">FAQ</TabsTrigger>
            <TabsTrigger value="upsells" data-testid="tab-upsells">Upsells</TabsTrigger>
            <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
            <TabsTrigger value="ai" data-testid="tab-ai">AI</TabsTrigger>
          </TabsList>

          <TabsContent value="basics" className="mt-6"><BasicsTab p={p} save={save} /></TabsContent>
          <TabsContent value="branding" className="mt-6"><BrandingTab p={p} save={save} /></TabsContent>
          <TabsContent value="policies" className="mt-6"><PoliciesTab p={p} save={save} /></TabsContent>
          <TabsContent value="amenities" className="mt-6"><AmenitiesTab p={p} save={save} /></TabsContent>
          <TabsContent value="rooms" className="mt-6"><SubCRUD propertyId={id} path="rooms" fields={["name", "capacity", "price_info", "description"]} /></TabsContent>
          <TabsContent value="faqs" className="mt-6"><SubCRUD propertyId={id} path="faqs" fields={["question", "answer", "category"]} /></TabsContent>
          <TabsContent value="upsells" className="mt-6"><SubCRUD propertyId={id} path="upsells" fields={["name", "description", "price"]} /></TabsContent>
          <TabsContent value="templates" className="mt-6"><SubCRUD propertyId={id} path="templates" fields={["type", "language", "subject", "content"]} /></TabsContent>
          <TabsContent value="ai" className="mt-6"><AITab p={p} save={save} /></TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

function Section({ title, desc, children }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
      <div className="mb-4">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {desc && <p className="text-sm text-slate-500 mt-0.5">{desc}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (<div><Label className="mb-1.5">{label}</Label>{children}</div>);
}

function BasicsTab({ p, save }) {
  const [f, setF] = useState({
    name: p.name, type: p.type, short_description: p.short_description, full_description: p.full_description,
    timezone: p.timezone, contact: { ...p.contact },
  });
  return (
    <Section title="Basics" desc="Identity and contact details shown to guests.">
      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Name"><Input data-testid="edit-name" value={f.name} onChange={(e) => setF({...f, name: e.target.value})} /></Field>
        <Field label="Property type">
          <Select value={f.type} onValueChange={(v) => setF({...f, type: v})}>
            <SelectTrigger data-testid="edit-type"><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="villa">Villa</SelectItem>
              <SelectItem value="boutique_hotel">Boutique hotel</SelectItem>
              <SelectItem value="apartment">Apartment</SelectItem>
              <SelectItem value="bnb">Bed & breakfast</SelectItem>
              <SelectItem value="hostel">Hostel</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Timezone"><Input data-testid="edit-timezone" value={f.timezone} onChange={(e) => setF({...f, timezone: e.target.value})} placeholder="Europe/Rome" /></Field>
        <Field label="Phone"><Input value={f.contact.phone} onChange={(e) => setF({...f, contact: {...f.contact, phone: e.target.value}})} /></Field>
        <Field label="Email"><Input value={f.contact.email} onChange={(e) => setF({...f, contact: {...f.contact, email: e.target.value}})} /></Field>
        <Field label="WhatsApp"><Input value={f.contact.whatsapp} onChange={(e) => setF({...f, contact: {...f.contact, whatsapp: e.target.value}})} /></Field>
        <Field label="Address"><Input value={f.contact.address} onChange={(e) => setF({...f, contact: {...f.contact, address: e.target.value}})} /></Field>
        <Field label="Google Maps link"><Input value={f.contact.maps_link} onChange={(e) => setF({...f, contact: {...f.contact, maps_link: e.target.value}})} /></Field>
        <Field label="Emergency contact"><Input value={f.contact.emergency_contact} onChange={(e) => setF({...f, contact: {...f.contact, emergency_contact: e.target.value}})} /></Field>
      </div>
      <Field label="Short description"><Input value={f.short_description} onChange={(e) => setF({...f, short_description: e.target.value})} /></Field>
      <Field label="Full description"><Textarea rows={5} value={f.full_description} onChange={(e) => setF({...f, full_description: e.target.value})} /></Field>
      <div className="flex justify-end">
        <Button data-testid="basics-save" onClick={() => save(f)} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Save className="h-4 w-4 mr-1.5" /> Save</Button>
      </div>
    </Section>
  );
}

function BrandingTab({ p, save }) {
  const [logo, setLogo] = useState(p.logo_url || "");
  const [hero, setHero] = useState(p.hero_url || "");
  const [gallery, setGallery] = useState(p.gallery || []);
  return (
    <Section title="Branding & media" desc="Logo, hero and gallery. Used by the chat widget and guest templates.">
      <Field label="Logo"><ImageUpload testid="upload-logo" value={logo} onChange={setLogo} /></Field>
      <Field label="Hero image"><ImageUpload testid="upload-hero" value={hero} onChange={setHero} /></Field>
      <div>
        <Label className="mb-1.5">Gallery</Label>
        <div className="grid sm:grid-cols-3 gap-3">
          {gallery.map((url, i) => (
            <div key={i} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-video">
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button onClick={() => setGallery(gallery.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 bg-white/90 rounded p-1 text-red-600 hover:bg-white">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <ImageUpload testid="upload-gallery" value="" onChange={(url) => url && setGallery([...gallery, url])} label="Add image" />
        </div>
      </div>
      <div className="flex justify-end">
        <Button data-testid="branding-save" onClick={() => save({ logo_url: logo, hero_url: hero, gallery })} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Save className="h-4 w-4 mr-1.5" /> Save</Button>
      </div>
    </Section>
  );
}

function PoliciesTab({ p, save }) {
  const [pol, setPol] = useState({ ...p.policies });
  const fields = [
    ["check_in_time", "Check-in time"], ["check_out_time", "Check-out time"],
    ["check_in_rules", "Check-in rules"], ["check_out_rules", "Check-out rules"],
    ["self_check_in", "Self check-in"], ["late_check_in_policy", "Late check-in"],
    ["parking", "Parking"], ["breakfast", "Breakfast"],
    ["wifi", "Wi-Fi"], ["pet_policy", "Pet policy"],
    ["children_policy", "Children policy"], ["smoking_policy", "Smoking policy"],
    ["cancellation_policy", "Cancellation"], ["payment_policy", "Payment"],
  ];
  return (
    <Section title="Policies & rules" desc="Every field the AI uses to answer policy questions.">
      <div className="grid md:grid-cols-2 gap-5">
        {fields.map(([k, label]) => (
          <Field key={k} label={label}>
            <Input data-testid={`policy-${k}`} value={pol[k] || ""} onChange={(e) => setPol({...pol, [k]: e.target.value})} />
          </Field>
        ))}
      </div>
      <div className="flex justify-end">
        <Button data-testid="policies-save" onClick={() => save({ policies: pol })} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Save className="h-4 w-4 mr-1.5" /> Save</Button>
      </div>
    </Section>
  );
}

function AmenitiesTab({ p, save }) {
  const [amens, setAmens] = useState([...(p.amenities || [])]);
  const [nearby, setNearby] = useState([...(p.nearby || [])]);
  const [transfers, setTransfers] = useState(p.transfers || "");
  const [newAm, setNewAm] = useState("");
  const [nearName, setNearName] = useState("");
  const [nearDist, setNearDist] = useState("");

  return (
    <Section title="Amenities & nearby" desc="Amenities, nearby points of interest and transfer info.">
      <div>
        <Label className="mb-1.5">Amenities</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {amens.map((a, i) => (
            <Badge key={i} className="bg-[#E0F2FE] text-[#0369A1] hover:bg-[#BAE6FD] cursor-pointer" onClick={() => setAmens(amens.filter((_, idx) => idx !== i))}>
              {a} ×
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input data-testid="amenity-input" value={newAm} onChange={(e) => setNewAm(e.target.value)} placeholder="e.g. Private pool" onKeyDown={(e) => { if (e.key === "Enter" && newAm.trim()) { setAmens([...amens, newAm.trim()]); setNewAm(""); }}} />
          <Button data-testid="amenity-add" variant="outline" onClick={() => { if (newAm.trim()) { setAmens([...amens, newAm.trim()]); setNewAm(""); }}}><Plus className="h-4 w-4" /></Button>
        </div>
      </div>

      <div>
        <Label className="mb-1.5">Nearby</Label>
        <div className="space-y-2 mb-3">
          {nearby.map((n, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="flex-1"><span className="font-medium">{n.name}</span> — {n.distance}</span>
              <button onClick={() => setNearby(nearby.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder="Name" value={nearName} onChange={(e) => setNearName(e.target.value)} />
          <Input placeholder="Distance" value={nearDist} onChange={(e) => setNearDist(e.target.value)} />
          <Button variant="outline" onClick={() => { if (nearName && nearDist) { setNearby([...nearby, { name: nearName, distance: nearDist }]); setNearName(""); setNearDist(""); }}}><Plus className="h-4 w-4" /></Button>
        </div>
      </div>

      <Field label="Transfers / airport info"><Textarea rows={3} value={transfers} onChange={(e) => setTransfers(e.target.value)} /></Field>
      <div className="flex justify-end">
        <Button data-testid="amenities-save" onClick={() => save({ amenities: amens, nearby, transfers })} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Save className="h-4 w-4 mr-1.5" /> Save</Button>
      </div>
    </Section>
  );
}

function AITab({ p, save }) {
  const [ai, setAi] = useState({
    tone: p.ai?.tone || "", mode: p.ai?.mode || "auto", paused: !!p.ai?.paused,
    supported_languages: p.ai?.supported_languages || ["en"],
    default_language: p.ai?.default_language || "en",
    escalation_keywords: (p.ai?.escalation_keywords || []).join(", "),
  });
  const [greeting, setGreeting] = useState(p.widget_greeting || "");

  function toggleLang(code) {
    setAi((prev) => ({
      ...prev,
      supported_languages: prev.supported_languages.includes(code)
        ? prev.supported_languages.filter((l) => l !== code)
        : [...prev.supported_languages, code],
    }));
  }

  return (
    <Section title="AI Employee settings" desc="How the AI behaves for this property.">
      <Field label="Tone of voice"><Input data-testid="ai-tone" value={ai.tone} onChange={(e) => setAi({...ai, tone: e.target.value})} placeholder="e.g. warm, relaxed, concierge-style" /></Field>

      <div className="grid md:grid-cols-2 gap-5">
        <Field label="Reply mode">
          <Select value={ai.mode} onValueChange={(v) => setAi({...ai, mode: v})}>
            <SelectTrigger data-testid="ai-mode"><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Fully automatic</SelectItem>
              <SelectItem value="draft">Draft only (human sends)</SelectItem>
              <SelectItem value="manual">Manual (no AI replies)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Default language">
          <Select value={ai.default_language} onValueChange={(v) => setAi({...ai, default_language: v})}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
              {LANGS.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <Switch data-testid="ai-paused" checked={ai.paused} onCheckedChange={(v) => setAi({...ai, paused: v})} />
        <div className="text-sm"><span className="font-medium">Pause AI</span> — AI will not reply. Conversations go to inbox.</div>
      </div>

      <div>
        <Label className="mb-2">Supported languages</Label>
        <div className="flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button key={l.code} data-testid={`lang-${l.code}`} onClick={() => toggleLang(l.code)} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${ai.supported_languages.includes(l.code) ? "bg-[#0369A1] text-white border-[#0369A1]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Escalation keywords (comma-separated)"><Input value={ai.escalation_keywords} onChange={(e) => setAi({...ai, escalation_keywords: e.target.value})} placeholder="refund, complaint, urgent" /></Field>

      <Field label="Chat widget greeting (optional)">
        <Textarea
          data-testid="ai-widget-greeting"
          rows={2}
          value={greeting}
          onChange={(e) => setGreeting(e.target.value)}
          placeholder="Leave empty to use the default greeting generated from your property name."
        />
      </Field>

      <div className="flex justify-end">
        <Button data-testid="ai-save" onClick={() => save({ widget_greeting: greeting, ai: { ...ai, escalation_keywords: ai.escalation_keywords.split(",").map(s => s.trim()).filter(Boolean) } })} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Save className="h-4 w-4 mr-1.5" /> Save</Button>
      </div>
    </Section>
  );
}

/** Generic sub-collection CRUD editor (rooms, faqs, upsells, templates). */
function SubCRUD({ propertyId, path, fields }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({});
  const labels = useMemo(() => ({
    name: "Name", capacity: "Capacity", price_info: "Price info", description: "Description",
    question: "Question", answer: "Answer", category: "Category",
    type: "Type", language: "Language", subject: "Subject", content: "Content",
    price: "Price",
  }), []);

  async function load() {
    const { data } = await api.get(`/properties/${propertyId}/${path}`);
    setItems(data);
  }
  useEffect(() => { load(); }, [propertyId, path]);

  async function add() {
    if (Object.values(form).every((v) => !String(v || "").trim())) return;
    await api.post(`/properties/${propertyId}/${path}`, form);
    setForm({});
    load();
    toast.success("Added");
  }
  async function del(id) {
    await api.delete(`/properties/${propertyId}/${path}/${id}`);
    load();
  }
  async function update(id, patch) {
    await api.patch(`/properties/${propertyId}/${path}/${id}`, patch);
    load();
  }

  const longFields = new Set(["answer", "description", "content"]);

  return (
    <Section title={path[0].toUpperCase() + path.slice(1)} desc="Add, edit and remove entries — all editable from the admin UI.">
      <div className="space-y-3">
        {items.map((it) => (
          <div key={it.id} data-testid={`sub-${path}-item`} className="rounded-xl border border-slate-200 p-4">
            <div className="grid md:grid-cols-2 gap-3">
              {fields.map((k) => (
                <Field key={k} label={labels[k] || k}>
                  {longFields.has(k) ? (
                    <Textarea rows={3} defaultValue={it[k] || ""} onBlur={(e) => e.target.value !== (it[k] || "") && update(it.id, { [k]: e.target.value })} />
                  ) : (
                    <Input defaultValue={it[k] || ""} onBlur={(e) => e.target.value !== (it[k] || "") && update(it.id, { [k]: e.target.value })} />
                  )}
                </Field>
              ))}
            </div>
            <div className="mt-3 flex justify-end">
              <button onClick={() => del(it.id)} className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"><Trash2 className="h-3 w-3" /> Delete</button>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-dashed border-slate-200 p-4 mt-6">
        <div className="text-sm font-medium mb-3 text-slate-700">Add new</div>
        <div className="grid md:grid-cols-2 gap-3">
          {fields.map((k) => (
            <Field key={k} label={labels[k] || k}>
              {longFields.has(k) ? (
                <Textarea data-testid={`sub-${path}-new-${k}`} rows={3} value={form[k] || ""} onChange={(e) => setForm({...form, [k]: e.target.value})} />
              ) : (
                <Input data-testid={`sub-${path}-new-${k}`} value={form[k] || ""} onChange={(e) => setForm({...form, [k]: e.target.value})} />
              )}
            </Field>
          ))}
        </div>
        <div className="flex justify-end mt-3">
          <Button data-testid={`sub-${path}-add`} onClick={add} className="bg-[#0369A1] hover:bg-[#0284C7] text-white"><Plus className="h-4 w-4 mr-1" /> Add</Button>
        </div>
      </div>
    </Section>
  );
}
