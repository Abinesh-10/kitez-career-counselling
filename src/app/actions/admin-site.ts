"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { emailField, parseForm, phoneField, type ActionState } from "@/lib/forms";
import { isPolicySlug, MAX_POLICY_CHARS, parsePolicyText } from "@/lib/policies";
import { MAX_PHOTO_BYTES, SITE_MEDIA_BUCKET } from "@/lib/site-media";
import { createAdminClient } from "@/lib/supabase/admin";

// Server Actions are public HTTP endpoints: every export starts with requireAdmin().

const done = (message: string, values?: Record<string, string>): ActionState => {
  revalidatePath("/", "layout");
  return { ok: true, message, values };
};
const fail = (message: string, values?: Record<string, string>): ActionState => ({ ok: false, message, values });

/** The table doesn't exist yet: the database update for this page hasn't been applied. */
const notSetUp = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";
const NOT_SET_UP = "This page isn’t switched on yet: the database update for it hasn’t been applied. Ask your developer to apply it.";

const httpsUrl = (what: string) =>
  z.string().trim().max(200, "That link is too long.").refine((value) => {
    if (value === "") return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, `Enter the full ${what} link, starting with https://, or leave it blank.`);

/** What kind of picture the bytes really are, whatever the file was called. */
function imageType(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", mime: "image/png" };
  const tag = (from: number) => String.fromCharCode(...bytes.slice(from, from + 4));
  if (tag(0) === "RIFF" && tag(8) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter her name.").max(80, "Keep the name under 80 characters."),
  role: z.string().trim().min(2, "Enter her role, for example Academic Consultant and Founder.").max(80, "Keep this under 80 characters."),
  qualifications: z.string().trim().max(200, "Keep this under 200 characters."),
  introduction: z.string().trim().min(10, "Write at least a sentence.").max(600, "Keep the introduction under 600 characters."),
  philosophy: z.string().trim().max(300, "Keep the quote under 300 characters."),
  linkedinUrl: httpsUrl("LinkedIn"),
});

export async function saveProfile(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(profileSchema, form);
  if (failure) return failure;

  const db = createAdminClient();
  const existing = await db.from("site_profile").select("photo_path").maybeSingle();
  if (existing.error) return fail(notSetUp(existing.error) ? NOT_SET_UP : "The profile couldn’t be saved.", values);
  const oldPath = (existing.data?.photo_path as string | null) ?? null;

  // a new photo, if one was chosen
  const file = form.get("photo");
  let newPath: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO_BYTES) return fail("That photo is too large to send. Choose another photo, or reload the page and try again.", values);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = imageType(bytes);
    if (!kind) return fail("That file isn’t a JPEG, PNG or WebP picture.", values);
    newPath = `counsellor-${randomUUID()}.${kind.ext}`;
    const upload = await db.storage.from(SITE_MEDIA_BUCKET).upload(newPath, bytes, { contentType: kind.mime, cacheControl: "31536000" });
    if (upload.error) return fail("The photo couldn’t be uploaded. Check that the database setup is complete, then try again.", values);
  }

  const removing = form.get("removePhoto") === "on";
  const photoPath = newPath ?? (removing ? null : oldPath);
  const { error } = await db.from("site_profile").upsert({
    id: true, counsellor_name: data.name, role: data.role, qualifications: data.qualifications,
    introduction: data.introduction, philosophy: data.philosophy, linkedin_url: data.linkedinUrl,
    photo_path: photoPath, updated_at: new Date().toISOString(),
  }, { onConflict: "id" });
  if (error) {
    if (newPath) await db.storage.from(SITE_MEDIA_BUCKET).remove([newPath]);
    return fail(notSetUp(error) ? NOT_SET_UP : "The profile couldn’t be saved.", values);
  }
  // the old picture is only deleted once the new profile is safely saved
  if (oldPath && oldPath !== photoPath) await db.storage.from(SITE_MEDIA_BUCKET).remove([oldPath]);
  return done(newPath ? "Saved. Your new photo is now on the site." : "Saved. The site now shows these details.", values);
}

const contactSchema = z.object({
  email: z.union([z.literal(""), emailField]),
  phone: phoneField,
  // people type +91 98765 43210; keep only the digits
  whatsapp: z.string().trim().transform((value) => value.replace(/[\s+()-]/g, ""))
    .refine((value) => value === "" || /^[0-9]{10,15}$/.test(value), "Enter the number with the country code, for example 91 98765 43210, or leave it blank."),
  address: z.string().trim().max(300, "Keep the address under 300 characters."),
  hours: z.string().trim().max(200, "Keep this under 200 characters."),
  instagramUrl: httpsUrl("Instagram"),
});

export async function saveContact(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(contactSchema, form);
  if (failure) return failure;
  const { error } = await createAdminClient().from("site_contact").upsert({
    id: true, email: data.email, phone: data.phone, whatsapp: data.whatsapp, address: data.address,
    hours: data.hours, instagram_url: data.instagramUrl, updated_at: new Date().toISOString(),
  }, { onConflict: "id" });
  if (error) return fail(notSetUp(error) ? NOT_SET_UP : "The contact details couldn’t be saved.", values);
  return done("Saved. Anything left blank is hidden on the site.", values);
}

const policySchema = z.object({
  slug: z.string().refine(isPolicySlug, "Unknown page."),
  summary: z.string().trim().min(1, "Write a one-line summary.").max(300, "Keep the summary under 300 characters."),
  body: z.string().max(MAX_POLICY_CHARS, "This is too long. Shorten it and try again."),
});

export async function savePolicy(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(policySchema, form);
  if (failure) return failure;
  const parsed = parsePolicyText(data.body);
  if (!parsed.ok) return { ok: false, message: "The text can’t be saved yet.", errors: { body: parsed.error }, values };

  const { error } = await createAdminClient().from("policy_pages").upsert({
    slug: data.slug, summary: data.summary, body: data.body.replace(/\r\n/g, "\n").trim(),
    is_draft: form.get("draft") === "on", updated_at: new Date().toISOString(),
  }, { onConflict: "slug" });
  if (error) return fail(notSetUp(error) ? NOT_SET_UP : "The page couldn’t be saved.", values);
  return done(form.get("draft") === "on"
    ? "Saved. The page shows a “Draft for approval” notice until you turn it off."
    : "Saved and published. The “Draft for approval” notice is off.", values);
}

export async function resetPolicy(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const slug = form.get("slug");
  if (!isPolicySlug(slug)) return fail("Unknown page.");
  const { error } = await createAdminClient().from("policy_pages").delete().eq("slug", slug);
  if (error) return fail(notSetUp(error) ? NOT_SET_UP : "The page couldn’t be reset.");
  return done("Back to the original wording.");
}
