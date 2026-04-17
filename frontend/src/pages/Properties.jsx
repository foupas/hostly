import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Plus, Copy, FileJson, MoreVertical, Building2, Trash2, Upload, Download, ExternalLink } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

const TEMPLATE_OPTIONS = [
  { id: "blank", label: "Blank", desc: "Start from scratch." },
  { id: "villa", label: "Villa", desc: "Preset: private pool, self check-in." },
  { id: "boutique_hotel", label: "Boutique hotel", desc: "Preset: 24/7 reception, breakfast." },
  { id: "apartment", label: "Apartment rental", desc: "Preset: self check-in, short stays." },
];

export default function Properties() {
  const [items, setItems] = useState([]);
  const [openNew, setOpenNew] = useState(false);
  const [openImport, setOpenImport] = useState(false);
  const nav = useNavigate();

  async function load() {
    const { data } = await api.get("/properties");
    setItems(data);
  }
  useEffect(() => { load(); }, []);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-8 py-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Properties</h1>
            <p className="text-sm text-slate-500 mt-1">Launch and manage accommodations.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button data-testid="btn-import-json" variant="outline" onClick={() => setOpenImport(true)}>
              <Upload className="h-4 w-4 mr-1.5" /> Import JSON
            </Button>
            <Button data-testid="btn-new-property" onClick={() => setOpenNew(true)} className="bg-[#0369A1] hover:bg-[#0284C7] text-white">
              <Plus className="h-4 w-4 mr-1.5" /> New property
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="properties-grid">
          {items.map((p) => (
            <PropertyCard key={p.id} p={p} onChanged={load} />
          ))}
          {items.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Building2 className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="mt-3 text-slate-600 font-medium">No properties yet</div>
              <div className="text-sm text-slate-400">Create your first one to get started.</div>
              <Button onClick={() => setOpenNew(true)} className="mt-4 bg-[#0369A1] hover:bg-[#0284C7] text-white">New property</Button>
            </div>
          )}
        </div>
      </div>

      <NewPropertyDialog open={openNew} onOpenChange={setOpenNew} onCreated={(p) => { setOpenNew(false); nav(`/dashboard/properties/${p.id}/wizard`); }} />
      <ImportDialog open={openImport} onOpenChange={setOpenImport} onImported={(p) => { setOpenImport(false); load(); nav(`/dashboard/properties/${p.id}`); }} />
    </DashboardLayout>
  );
}

function PropertyCard({ p, onChanged }) {
  const [dupOpen, setDupOpen] = useState(false);

  async function exportJson() {
    const { data } = await api.get(`/properties/${p.id}/export`);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${p.slug}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  async function del() {
    if (!confirm(`Delete "${p.name}"? This removes all related data.`)) return;
    await api.delete(`/properties/${p.id}`);
    onChanged?.();
  }

  return (
    <div data-testid={`property-card-${p.slug}`} className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-soft shadow-soft-hover transition-shadow">
      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
        {p.hero_url ? (
          <img src={p.hero_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-slate-300">
            <Building2 className="h-8 w-8" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <Badge className="bg-white/90 text-slate-700 capitalize font-medium">{p.template_type?.replace("_", " ")}</Badge>
          {p.status === "published" ? (
            <Badge className="bg-[#DCFCE7] text-[#166534]">Published</Badge>
          ) : (
            <Badge className="bg-[#FEF3C7] text-[#92400E]">Draft</Badge>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button data-testid={`menu-${p.slug}`} className="p-1.5 rounded-md bg-white/90 hover:bg-white text-slate-700"><MoreVertical className="h-4 w-4"/></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => setDupOpen(true)} data-testid={`duplicate-${p.slug}`}>
                <Copy className="h-4 w-4 mr-2" /> Duplicate as new
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportJson}>
                <Download className="h-4 w-4 mr-2" /> Export JSON
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={del} className="text-red-600 focus:text-red-600">
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="p-5">
        <Link to={`/dashboard/properties/${p.id}`} className="block">
          <h3 className="font-semibold text-slate-900 group-hover:text-[#0369A1]">{p.name}</h3>
          <p className="text-sm text-slate-500 line-clamp-2 mt-1 min-h-[40px]">{p.short_description || "No description yet."}</p>
        </Link>
        <div className="mt-4 flex items-center justify-between">
          <Link to={`/dashboard/properties/${p.id}`} className="text-sm text-[#0369A1] hover:underline font-medium">
            Manage →
          </Link>
          <Link to={`/chat/${p.slug}`} target="_blank" className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
            <ExternalLink className="h-3 w-3" /> Widget
          </Link>
        </div>
      </div>
      <DuplicateDialog open={dupOpen} onOpenChange={setDupOpen} sourceProp={p} onDone={() => { setDupOpen(false); onChanged?.(); }} />
    </div>
  );
}

function NewPropertyDialog({ open, onOpenChange, onCreated }) {
  const [name, setName] = useState("");
  const [template, setTemplate] = useState("villa");
  const [loading, setLoading] = useState(false);

  async function create() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post("/properties", { name: name.trim(), template });
      onCreated?.(data);
      setName("");
    } finally { setLoading(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="new-property-dialog">
        <DialogHeader>
          <DialogTitle>Create a new property</DialogTitle>
          <DialogDescription>Start from a template — you can edit everything later.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Property name</Label>
            <Input data-testid="new-property-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Villa Serena" />
          </div>
          <div>
            <Label>Template</Label>
            <div className="grid sm:grid-cols-2 gap-3 mt-2">
              {TEMPLATE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`template-${t.id}`}
                  onClick={() => setTemplate(t.id)}
                  className={`text-left p-4 rounded-xl border transition-all ${template === t.id ? "border-[#0369A1] bg-[#E0F2FE]" : "border-slate-200 hover:bg-slate-50"}`}
                >
                  <div className="font-semibold text-sm">{t.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid="new-property-create" onClick={create} disabled={loading || !name.trim()} className="bg-[#0369A1] hover:bg-[#0284C7] text-white">
            {loading ? "Creating…" : "Create property"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DuplicateDialog({ open, onOpenChange, sourceProp, onDone }) {
  const [newName, setNewName] = useState("");
  const [opts, setOpts] = useState({ copy_branding: true, copy_faq: true, copy_policies: true, copy_rooms: true, copy_templates: true, copy_languages: true });
  const [loading, setLoading] = useState(false);

  async function dup() {
    if (!newName.trim()) return;
    setLoading(true);
    try {
      await api.post("/properties/duplicate", { source_property_id: sourceProp.id, new_name: newName.trim(), ...opts });
      onDone?.();
      setNewName("");
    } finally { setLoading(false); }
  }

  const toggles = [
    ["copy_branding", "Branding & media"],
    ["copy_faq", "FAQ entries"],
    ["copy_policies", "Policies"],
    ["copy_rooms", "Room types"],
    ["copy_templates", "Message templates & upsells"],
    ["copy_languages", "Language settings"],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="duplicate-dialog">
        <DialogHeader>
          <DialogTitle>Duplicate "{sourceProp?.name}"</DialogTitle>
          <DialogDescription>Conversations, leads and private guest data are never copied.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>New property name</Label>
            <Input data-testid="duplicate-new-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Villa Serena - Copy" />
          </div>
          <div className="space-y-2">
            {toggles.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox data-testid={`dup-${key}`} checked={opts[key]} onCheckedChange={(v) => setOpts({...opts, [key]: !!v})} />
                {label}
              </label>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid="duplicate-submit" onClick={dup} disabled={loading || !newName.trim()} className="bg-[#0369A1] hover:bg-[#0284C7] text-white">
            {loading ? "Duplicating…" : "Duplicate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ImportDialog({ open, onOpenChange, onImported }) {
  const [jsonText, setJsonText] = useState("");
  const [newName, setNewName] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function importIt() {
    setErr("");
    let cfg;
    try { cfg = JSON.parse(jsonText); }
    catch { setErr("Invalid JSON"); return; }
    setLoading(true);
    try {
      const { data } = await api.post("/properties/import", { config: cfg, new_name: newName || undefined });
      onImported?.(data);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Import failed");
    } finally { setLoading(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="import-dialog">
        <DialogHeader>
          <DialogTitle>Import property from JSON</DialogTitle>
          <DialogDescription>Paste a previously exported property config.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Override name (optional)</Label>
            <Input data-testid="import-name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div>
            <Label>JSON config</Label>
            <textarea
              data-testid="import-json"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full h-60 rounded-lg border border-slate-200 p-3 text-xs font-mono"
              placeholder='{"property": {"name": "..."}}'
            />
          </div>
          {err && <div className="text-sm text-red-600">{err}</div>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid="import-submit" onClick={importIt} disabled={loading || !jsonText} className="bg-[#0369A1] hover:bg-[#0284C7] text-white">
            <FileJson className="h-4 w-4 mr-1" /> {loading ? "Importing…" : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
