import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, MessageSquare, Building2, Globe2, Workflow } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      {/* Nav */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#0369A1] text-white flex items-center justify-center font-bold">H</div>
            <div className="font-bold tracking-tight">Hostly</div>
            <span className="text-xs text-slate-400 ml-2 uppercase tracking-wider">AI Employee</span>
          </div>
          <nav className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost" data-testid="nav-login">Log in</Button>
            </Link>
            <Link to="/register">
              <Button data-testid="nav-register" className="bg-[#0369A1] hover:bg-[#0284C7] text-white">Get started</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-16 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 mb-5">
            <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" /> Multi-tenant SaaS · Claude 4.5
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
            The AI employee for
            <br />
            <span className="text-[#0369A1]">hospitality teams.</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
            Answer guest questions 24/7, capture booking inquiries, and send pre-arrival information —
            across villas, boutique hotels and apartments. One codebase, unlimited properties.
          </p>
          <div className="mt-8 flex items-center gap-3">
            <Link to="/register">
              <Button data-testid="hero-cta-register" size="lg" className="bg-[#0369A1] hover:bg-[#0284C7] text-white rounded-lg">
                Start free <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
            <Link to="/demo">
              <Button data-testid="hero-cta-demo" size="lg" variant="outline" className="rounded-lg">
                Try the chat widget
              </Button>
            </Link>
          </div>
          <div className="mt-6 text-xs text-slate-500">
            Try the seeded demo workspace from the{" "}
            <Link to="/login" className="text-[#0369A1] hover:underline font-medium">login page</Link>.
          </div>
        </div>
        <div className="relative">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-soft p-6" aria-hidden="true">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[#0369A1] text-white flex items-center justify-center text-sm font-semibold">★</div>
                <div>
                  <div className="text-sm font-semibold">Your property</div>
                  <div className="text-[11px] text-slate-400">AI Assistant · online</div>
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-[#0F766E] font-semibold">FAQ</span>
            </div>
            <div className="pt-4 space-y-2">
              <div className="flex justify-end">
                <div className="bubble-guest rounded-2xl rounded-br-sm px-3.5 py-2 text-sm max-w-[80%]">Hi! I have a question about the property.</div>
              </div>
              <div className="flex justify-start">
                <div className="bubble-ai rounded-2xl rounded-bl-sm px-3.5 py-2 text-sm max-w-[80%]">Of course — I can help with check-in, amenities, house rules and booking inquiries.</div>
              </div>
              <div className="flex justify-end">
                <div className="bubble-guest rounded-2xl rounded-br-sm px-3.5 py-2 text-sm max-w-[80%]">What time is check-in?</div>
              </div>
              <div className="flex justify-start">
                <div className="bubble-ai rounded-2xl rounded-bl-sm px-3.5 py-2 text-sm max-w-[80%]">Your check-in time is configured in the admin panel. The AI always answers from your own property data.</div>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-3 -right-3 rounded-xl bg-[#0F766E] text-white px-3 py-2 text-xs shadow-lg">
            Per-property knowledge · multilingual
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-6">
        {[
          { icon: Building2, title: "Multi-tenant by design", text: "Manage many properties under one organization — branding, policies, FAQ, templates per property." },
          { icon: Workflow, title: "Template & clone", text: "Launch a new villa, boutique or apartment in minutes. Clone from existing or import from JSON." },
          { icon: MessageSquare, title: "Human takeover", text: "Draft, auto, or manual modes. Pause AI per property. Every conversation is fully editable." },
          { icon: Globe2, title: "Multilingual", text: "Reply in the guest's language from day one. Configure supported languages per property." },
          { icon: Sparkles, title: "Powered by Claude 4.5", text: "Strict guardrails — never invents availability, prices or refund decisions." },
          { icon: MessageSquare, title: "Leads + inbox", text: "Booking inquiries become leads. Track status from new → hot → confirmed." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-soft">
            <div className="h-9 w-9 rounded-lg bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center mb-4">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">{title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Hostly — Hospitality AI Employee Template.
      </footer>
    </div>
  );
}
