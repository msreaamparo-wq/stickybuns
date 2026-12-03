"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ImageIcon } from "../icons";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Uploads straight to Supabase Storage. Storage policies only allow the owner to write. */
export function ImageUpload({
  bucket,
  value,
  onChange,
  label = "Photo",
  aspect = "aspect-[4/5]",
}: {
  bucket: "sb-product-photos" | "sb-gallery-photos";
  value: string | null;
  onChange: (url: string | null, path: string | null) => void;
  label?: string;
  aspect?: string;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!TYPES.includes(file.type)) return setError("Use a JPG, PNG, WebP or AVIF image.");
    if (file.size > MAX) return setError("Choose an image under 5 MB.");
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    const supabase = createClient();
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (upErr) return setError(upErr.message.includes("row-level") ? "Only the owner can upload photos." : upErr.message);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    onChange(data.publicUrl, path);
  }

  return (
    <div>
      <p className="field-label">{label}</p>
      <div className={`relative overflow-hidden rounded-sm border hairline bg-cream ${aspect} w-full max-w-xs`}>
        {value ? (
          <Image src={value} alt="" fill sizes="320px" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-warmgray">
            <ImageIcon size={28} />
            <span className="text-[0.8125rem]">No photo yet</span>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label htmlFor={id} className={`btn btn-secondary btn-sm ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "Uploading…" : value ? "Replace photo" : "Upload photo"}
        </label>
        <input
          id={id}
          type="file"
          accept={TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
        {value && (
          <button type="button" className="btn btn-quiet text-[0.875rem]" onClick={() => onChange(null, null)}>
            Remove
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-[0.875rem] text-danger">{error}</p>}
      <p className="field-hint">JPG, PNG or WebP, up to 5 MB. Use real photos of Stickybuns products.</p>
    </div>
  );
}
