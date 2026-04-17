import { useParams } from "react-router-dom";
import ChatWidget from "@/components/ChatWidget";
import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function ChatDemo() {
  const { slug } = useParams();
  const [property, setProperty] = useState(null);

  useEffect(() => {
    api.get(`/widget/property/${slug}`, { withCredentials: false })
      .then(({ data }) => setProperty(data))
      .catch(() => setProperty(null));
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        <img src="https://static.prod-images.emergentagent.com/jobs/a15ee27e-464b-4343-bd1e-a12876c8cfd5/images/57007a14ad750e2ff9528f75b3aafeca9c680496f513aeb0c6b189f0a6392f6d.png" alt="" className="h-full w-full object-cover" />
      </div>
      <div className="relative max-w-3xl mx-auto px-6 pt-24 pb-32">
        <div className="text-xs uppercase tracking-[0.2em] opacity-60">Widget preview</div>
        <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight">
          {property?.name || "Loading…"}
        </h1>
        {property && <p className="mt-4 text-white/80 max-w-2xl">{property.short_description}</p>}
        <div className="mt-8 text-white/60 text-sm">
          This is how the embeddable widget would appear on a property's public website. Click the bubble to start a chat.
        </div>
      </div>
      <ChatWidget slug={slug} defaultOpen={true} />
    </div>
  );
}
