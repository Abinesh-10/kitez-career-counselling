"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fitWithin, PHOTO_MAX_SIDE } from "@/lib/image-fit";
import { MAX_PHOTO_BYTES } from "@/lib/site-media";

const KEEP_TYPES = ["image/jpeg", "image/png", "image/webp"];
const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/**
 * Lets her choose any photo. Large ones (phone photos are often 3 to 8 MB) are shrunk in
 * the browser before sending, so the form never rejects a photo for its size. The server
 * still checks what arrives. The file that is sent travels in a hidden input named `name`.
 */
export function PhotoPicker({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const id = useId();
  const chooser = useRef<HTMLInputElement>(null);
  const outgoing = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  // after a save the form resets itself; forget the old choice with it
  useEffect(() => {
    const form = chooser.current?.form;
    const clear = () => { setNote(""); setError(""); };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  function send(file: File | null) {
    const holder = new DataTransfer();
    if (file) holder.items.add(file);
    if (outgoing.current) outgoing.current.files = holder.files;
  }

  async function choose(file: File | undefined) {
    setError(""); setNote(""); send(null);
    if (!file) return;
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      setError("That file can’t be read as a picture. Choose a JPEG or PNG photo.");
      if (chooser.current) chooser.current.value = "";
      return;
    }
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const small = file.size <= MAX_PHOTO_BYTES && width === bitmap.width && height === bitmap.height && KEEP_TYPES.includes(file.type);
    if (small) {
      bitmap.close();
      send(file);
      setNote(`${file.name} (${kb(file.size)}) is ready.`);
      return;
    }

    // shrink in halves, which keeps far more detail than one big jump
    let source: CanvasImageSource = bitmap;
    let currentWidth = bitmap.width, currentHeight = bitmap.height;
    let canvas = document.createElement("canvas");
    while (true) {
      const nextWidth = Math.max(width, Math.round(currentWidth / 2)), nextHeight = Math.max(height, Math.round(currentHeight / 2));
      canvas = document.createElement("canvas");
      canvas.width = nextWidth; canvas.height = nextHeight;
      const context = canvas.getContext("2d");
      if (!context) { setError("This browser can’t resize pictures. Choose a smaller photo."); bitmap.close(); return; }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      // a transparent PNG would turn black as a JPEG
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, nextWidth, nextHeight);
      context.drawImage(source, 0, 0, nextWidth, nextHeight);
      source = canvas; currentWidth = nextWidth; currentHeight = nextHeight;
      if (nextWidth === width && nextHeight === height) break;
    }
    bitmap.close();

    let blob: Blob | null = null;
    for (const quality of [0.95, 0.9, 0.82, 0.72, 0.6, 0.45]) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_PHOTO_BYTES) break;
    }
    if (!blob || blob.size > MAX_PHOTO_BYTES) {
      setError("This photo couldn’t be made small enough. Try a different one.");
      return;
    }
    send(new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" }));
    setNote(`${file.name} (${kb(file.size)}) was made smaller to ${kb(blob.size)}, at most ${PHOTO_MAX_SIDE} pixels wide, and is ready.`);
  }

  return (
    <div className="field">
      <label htmlFor={id} className="label">{label}</label>
      <input
        ref={chooser} id={id} type="file" accept="image/jpeg,image/png,image/webp" className="input"
        aria-invalid={error ? true : undefined} aria-describedby={`${id}-hint`}
        onChange={(event) => { void choose(event.target.files?.[0]); }}
      />
      {/* the picture that is actually sent */}
      <input ref={outgoing} type="file" name={name} hidden tabIndex={-1} aria-hidden />
      <p id={`${id}-hint`} className="hint">{hint}</p>
      {note && <p role="status" className="hint font-semibold text-brand">{note}</p>}
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}
