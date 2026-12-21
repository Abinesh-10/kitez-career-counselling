"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fitWithin, PHOTO_MAX_SIDE } from "@/lib/image-fit";
import { MAX_PHOTO_BYTES } from "@/lib/site-media";

const KEEP_TYPES = ["image/jpeg", "image/png", "image/webp"];
const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/**
 * The profile photo: shows the picture that is on the website, lets her choose another (the
 * preview changes at once) or go back to the original, and says plainly that nothing changes on
 * the website until she saves. Large photos (phone photos are often 3 to 8 MB) are shrunk in the
 * browser before sending, so the form never rejects a photo for its size; the server still checks
 * what arrives. The file that is sent travels in a hidden input named `name`.
 */
export function PhotoPicker({
  name, removeName, currentUrl, originalUrl, hasCustomPhoto,
}: {
  name: string;
  /** the field that tells the server to go back to the original photo */
  removeName: string;
  /** the photo on the website now */
  currentUrl: string;
  /** the photo built into the site */
  originalUrl: string;
  hasCustomPhoto: boolean;
}) {
  const id = useId();
  const chooser = useRef<HTMLInputElement>(null);
  const outgoing = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ url: string; label: string } | null>(null);
  const [useOriginal, setUseOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // the preview is a temporary address that must be released when it is replaced
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  function send(file: File | null) {
    const holder = new DataTransfer();
    if (file) holder.items.add(file);
    if (outgoing.current) outgoing.current.files = holder.files;
  }

  function clearChoice() {
    send(null);
    if (chooser.current) chooser.current.value = "";
    setPicked(null); setUseOriginal(false); setError("");
  }

  // after a save the form resets itself; forget the choice with it
  useEffect(() => {
    const form = chooser.current?.form;
    form?.addEventListener("reset", clearChoice);
    return () => form?.removeEventListener("reset", clearChoice);
  }, []);

  async function choose(file: File | undefined) {
    setError(""); setUseOriginal(false); send(null); setPicked(null);
    if (!file) return;
    setBusy(true);
    try {
      const prepared = await prepare(file);
      if ("error" in prepared) { setError(prepared.error); if (chooser.current) chooser.current.value = ""; return; }
      send(prepared.file);
      setPicked({ url: URL.createObjectURL(prepared.file), label: prepared.label });
    } finally {
      setBusy(false);
    }
  }

  const shown = picked?.url ?? (useOriginal ? originalUrl : currentUrl);
  const pending = Boolean(picked) || useOriginal;
  const status = busy
    ? "Getting your photo ready…"
    : picked
      ? `New photo chosen (${picked.label}). It will appear on the website after you press “Save profile”.`
      : useOriginal
        ? "The original photo will come back after you press “Save profile”."
        : hasCustomPhoto
          ? "This is the photo on your website now."
          : "This is the original photo that comes with the site.";

  return (
    <div className="flex flex-wrap items-start gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={shown} alt="Preview of your photo"
        className={`size-36 shrink-0 rounded-sm border-2 bg-brand-dark object-cover ${pending ? "border-lagoon" : "border-line"}`}
      />
      <div className="min-w-0 flex-1 basis-60">
        <p className="label">Your photo</p>
        <p role="status" aria-live="polite" className={`text-sm leading-6 ${pending ? "font-semibold text-brand" : "text-muted"}`}>{status}</p>
        {error && <p role="alert" className="mt-1 text-sm font-semibold text-danger">{error}</p>}

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => chooser.current?.click()}>
            {picked ? "Choose a different photo" : "Choose a photo"}
          </button>
          {hasCustomPhoto && !useOriginal && !picked && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { clearChoice(); setUseOriginal(true); }}>
              Use the original photo
            </button>
          )}
          {pending && (
            <button type="button" className="btn btn-sm text-muted underline underline-offset-4" onClick={clearChoice}>
              Cancel
            </button>
          )}
        </div>
        <p id={`${id}-hint`} className="mt-3 text-xs leading-5 text-muted">
          Any photo from your phone or computer will do. A square picture of your face works best.
        </p>

        {/* the real file chooser is the button above; this input stays out of sight */}
        <input
          ref={chooser} id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1}
          aria-label="Choose a photo" aria-describedby={`${id}-hint`}
          onChange={(event) => { void choose(event.target.files?.[0]); }}
        />
        {/* the picture that is actually sent */}
        <input ref={outgoing} type="file" name={name} hidden tabIndex={-1} aria-hidden />
        {useOriginal && <input type="hidden" name={removeName} value="on" />}
      </div>
    </div>
  );
}

/** Reads the chosen file; sends it as it is when it already fits, otherwise a smaller sharp copy. */
async function prepare(file: File): Promise<{ file: File; label: string } | { error: string }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { error: "That file can’t be read as a picture. Choose a JPEG or PNG photo." };
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  if (file.size <= MAX_PHOTO_BYTES && width === bitmap.width && height === bitmap.height && KEEP_TYPES.includes(file.type)) {
    bitmap.close();
    return { file, label: kb(file.size) };
  }

  // shrink in halves, which keeps far more detail than one big jump
  let source: CanvasImageSource = bitmap;
  let canvas = document.createElement("canvas");
  let currentWidth = bitmap.width, currentHeight = bitmap.height;
  for (;;) {
    const nextWidth = Math.max(width, Math.round(currentWidth / 2)), nextHeight = Math.max(height, Math.round(currentHeight / 2));
    canvas = document.createElement("canvas");
    canvas.width = nextWidth; canvas.height = nextHeight;
    const context = canvas.getContext("2d");
    if (!context) { bitmap.close(); return { error: "This browser can’t resize pictures. Choose a smaller photo." }; }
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
  if (!blob || blob.size > MAX_PHOTO_BYTES) return { error: "This photo couldn’t be made small enough. Try a different one." };
  const name = `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`;
  return { file: new File([blob], name, { type: "image/jpeg" }), label: `made smaller to ${kb(blob.size)}, at most ${PHOTO_MAX_SIDE} pixels wide` };
}
