import { useRef, useState } from "react";
import { Upload, Loader2, Image as ImageIcon } from "lucide-react";
import api, { API_BASE } from "@/lib/api";

export default function ImageUpload({ value, onChange, label = "Upload image", testid = "image-upload" }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post("/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
      onChange?.(data.url.startsWith("/") ? `${process.env.REACT_APP_BACKEND_URL}${data.url}` : data.url);
    } catch (err) {
      setError("Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-start gap-4" data-testid={testid}>
      <div className="h-20 w-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
        {value ? (
          <img src={value} alt="preview" className="h-full w-full object-cover" />
        ) : (
          <ImageIcon className="h-5 w-5 text-slate-400" />
        )}
      </div>
      <div className="flex-1">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm hover:bg-slate-50"
          disabled={uploading}
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "Uploading…" : label}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleFile}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange?.("")}
            className="ml-2 text-xs text-slate-500 hover:text-red-600"
          >
            Remove
          </button>
        )}
        {error && <div className="mt-1 text-xs text-red-600">{error}</div>}
      </div>
    </div>
  );
}
