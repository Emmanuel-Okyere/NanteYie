"use client";
import { useState } from "react";

/** Shrinks phone photos in the browser before they are sent: uploads stay quick and within the host's limit */
async function shrink(f: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 400_000) return f;
  const img = await createImageBitmap(f).catch(() => null);
  if (!img) return f;
  const k = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
  return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : f;
}

export function FilePicker({ name, pdf, multiple, required }: { name: string; pdf?: boolean; multiple?: boolean; required?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <input type="file" name={name} multiple={multiple} required={required} aria-label={pdf ? "Photo or PDF" : "Photos"} accept={`image/jpeg,image/png,image/webp${pdf ? ",application/pdf" : ""}`}
        className="block w-full text-sm file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-semibold"
        onChange={async (e) => {
          const el = e.currentTarget;
          setBusy(true);
          const dt = new DataTransfer();
          for (const f of Array.from(el.files ?? [])) dt.items.add(await shrink(f));
          el.files = dt.files;
          setBusy(false);
        }} />
      {busy && <p className="mt-1 text-sm text-soft">Preparing photo…</p>}
    </div>
  );
}
