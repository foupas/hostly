import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import api from "@/lib/api";

/**
 * Public chat widget bound to a property by slug.
 * Reusable component — NO property-specific logic; all config comes from API.
 */
export default function ChatWidget({ slug, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [property, setProperty] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

    useEffect(() => {
    if (!slug) return;
    api.get(`/widget/property/${slug}`, { withCredentials: false })
      .then(({ data }) => {
        setProperty(data);
        const greeting = (data.widget_greeting && data.widget_greeting.trim())
          || `Hi! I'm the ${data.name} virtual assistant. How can I help you today?`;
        setMessages([{ sender: "ai", text: greeting }]);
      })
      .catch(() => setProperty(null));
  }, [slug]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function send() {
    const text = input.trim();
    if (!text || sending || !property) return;
    setInput("");
    setMessages((m) => [...m, { sender: "guest", text }]);
    setSending(true);
    try {
      const { data } = await api.post("/widget/send", {
        property_slug: slug,
        conversation_id: conversationId,
        text,
      }, { withCredentials: false });
      if (!conversationId) setConversationId(data.conversation_id);
      if (data.ai_reply) {
        setMessages((m) => [...m, { sender: "ai", text: data.ai_reply, mode: data.mode }]);
      } else {
        setMessages((m) => [...m, { sender: "ai", text: "Thanks — a team member will be with you shortly." }]);
      }
    } catch {
      setMessages((m) => [...m, { sender: "ai", text: "Something went wrong. Please try again." }]);
    } finally {
      setSending(false);
    }
  }

  if (!property) {
    return (
      <button
        data-testid="chat-widget-launcher-disabled"
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-slate-300 text-white shadow-lg"
        disabled
      />
    );
  }

  return (
    <>
      {!open && (
        <button
          data-testid="chat-widget-launcher"
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-[#0369A1] hover:bg-[#0284C7] text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 z-[9999]"
          aria-label="Open chat"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
      {open && (
        <div
          data-testid="chat-widget-window"
          className="fixed bottom-6 right-6 w-[360px] max-w-[94vw] h-[560px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden z-[9999]"
        >
          <div className="bg-[#0369A1] px-4 py-3 text-white flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 rounded-full bg-white/15 flex items-center justify-center text-sm font-semibold">
                {property.name?.[0]}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{property.name}</div>
                <div className="text-[11px] opacity-80">Usually replies in a few minutes</div>
              </div>
            </div>
            <button
              data-testid="chat-widget-close"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-2 bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.sender === "guest" ? "justify-end" : "justify-start"}`}>
                <div
                  data-testid={`chat-msg-${m.sender}`}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    m.sender === "guest" ? "bubble-guest rounded-br-sm" :
                    m.sender === "human" ? "bubble-human rounded-bl-sm" :
                    "bubble-ai rounded-bl-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="text-xs text-slate-400 px-2">AI is typing…</div>
            )}
          </div>

          <div className="border-t border-slate-100 p-2 bg-white flex items-center gap-2">
            <input
              data-testid="chat-widget-input"
              className="flex-1 px-3 py-2 text-sm outline-none rounded-lg bg-slate-50 border border-slate-100 focus:border-[#0369A1]"
              placeholder="Type your message…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              disabled={sending}
            />
            <button
              data-testid="chat-widget-send"
              onClick={send}
              disabled={sending || !input.trim()}
              className="p-2 rounded-lg bg-[#0369A1] text-white hover:bg-[#0284C7] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
