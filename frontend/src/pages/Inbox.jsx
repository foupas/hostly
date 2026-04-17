import { useEffect, useState, useRef } from "react";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Send, AlertTriangle, Pause, MessageSquare } from "lucide-react";

export default function Inbox() {
  const [conversations, setConversations] = useState([]);
  const [props, setProps] = useState({});
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const scrollRef = useRef(null);

  async function loadConvs() {
    const { data } = await api.get("/conversations/all");
    setConversations(data);
    const propsData = await api.get("/properties");
    const map = {};
    propsData.data.forEach((p) => { map[p.id] = p; });
    setProps(map);
    if (!selected && data.length) selectConv(data[0]);
  }
  useEffect(() => { loadConvs(); /* eslint-disable-next-line */ }, []);

  async function selectConv(c) {
    setSelected(c);
    setLoadingMsgs(true);
    const { data } = await api.get(`/conversations/${c.id}/messages`);
    setMessages(data);
    setLoadingMsgs(false);
    setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 50);
  }

  async function sendHuman() {
    if (!input.trim() || !selected) return;
    const text = input;
    setInput("");
    try {
      await api.post(`/conversations/${selected.id}/human-reply`, { text });
      const { data } = await api.get(`/conversations/${selected.id}/messages`);
      setMessages(data);
      toast.success("Reply sent. AI paused for this conversation.");
      loadConvs();
    } catch { toast.error("Failed to send"); }
  }

  async function toggleAi() {
    const patch = { ai_enabled: !selected.ai_enabled, status: !selected.ai_enabled ? "open" : "human_takeover" };
    const { data } = await api.patch(`/conversations/${selected.id}`, patch);
    setSelected(data);
    loadConvs();
  }

  return (
    <DashboardLayout>
      <div className="h-screen flex">
        {/* List */}
        <div className="w-80 shrink-0 border-r border-slate-200 bg-white flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold">Inbox</h2>
            <div className="text-xs text-slate-500 mt-0.5">{conversations.length} conversation{conversations.length === 1 ? "" : "s"}</div>
          </div>
          <div className="flex-1 overflow-y-auto" data-testid="inbox-list">
            {conversations.map((c) => (
              <button
                key={c.id}
                data-testid={`inbox-conv-${c.id}`}
                onClick={() => selectConv(c)}
                className={`w-full text-left px-5 py-4 border-b border-slate-50 hover:bg-slate-50 transition-colors ${selected?.id === c.id ? "bg-[#E0F2FE]" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 truncate">{c.guest_name || "Guest"}</div>
                    <div className="text-xs text-slate-500 truncate">{props[c.property_id]?.name || "—"}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {c.needs_review && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
                    {c.status === "human_takeover" && <Badge className="bg-[#CCFBF1] text-[#0F766E] text-[10px]">Human</Badge>}
                  </div>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 uppercase tracking-wider">{c.mode}</div>
              </button>
            ))}
            {conversations.length === 0 && (
              <div className="p-6 text-center text-sm text-slate-400">
                <MessageSquare className="h-6 w-6 mx-auto text-slate-300" />
                <div className="mt-2">No conversations yet</div>
              </div>
            )}
          </div>
        </div>

        {/* Thread */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
          {selected ? (
            <>
              <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{selected.guest_name}</div>
                  <div className="text-xs text-slate-500">{props[selected.property_id]?.name} · channel: {selected.channel}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-slate-100 text-slate-700 uppercase text-[10px]">{selected.mode}</Badge>
                  <Button data-testid="toggle-ai" variant="outline" size="sm" onClick={toggleAi}>
                    <Pause className="h-3.5 w-3.5 mr-1" />
                    {selected.ai_enabled ? "Take over" : "Re-enable AI"}
                  </Button>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-2" data-testid="inbox-thread">
                {loadingMsgs && <div className="text-sm text-slate-400">Loading…</div>}
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.sender === "guest" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.sender === "guest" ? "bg-white border border-slate-200 rounded-bl-sm" :
                      m.sender === "human" ? "bubble-human rounded-br-sm" :
                      "bubble-guest rounded-br-sm"
                    }`}>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 bg-white px-6 py-4">
                <div className="flex items-center gap-2">
                  <input
                    data-testid="human-reply-input"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0369A1] outline-none"
                    placeholder="Type a reply as a human agent…"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendHuman()}
                  />
                  <Button data-testid="human-reply-send" onClick={sendHuman} className="bg-[#0F766E] hover:bg-[#0D9488] text-white">
                    <Send className="h-4 w-4 mr-1" /> Send
                  </Button>
                </div>
                <div className="mt-2 text-[11px] text-slate-400">Sending a human reply pauses AI for this conversation.</div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Select a conversation</div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
