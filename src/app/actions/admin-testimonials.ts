"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { parseForm, uuidField, type ActionState } from "@/lib/forms";
import { createAdminClient } from "@/lib/supabase/admin";

// Server Actions are public HTTP endpoints: every export starts with requireAdmin().

const done = (message: string): ActionState => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};
const fail = (message: string, values?: Record<string, string>): ActionState => ({ ok: false, message, values });

/** The table doesn't exist yet: the database update for this section hasn't been applied. */
const notSetUp = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";
const NOT_SET_UP = "This section isn’t switched on yet: the database update for it hasn’t been applied. Ask your developer to apply it.";

const addSchema = z.object({
  quote: z.string().trim().min(10, "Write what they said, at least a sentence.").max(600, "Keep it under 600 characters."),
  attribution: z.string().trim().min(2, "Say who it is from, for example: Parent of a Class 12 student.").max(80, "Keep this under 80 characters."),
  relation: z.enum(["Parent", "Student"], "Choose whether it is from a parent or a student."),
  permission: z.literal("on", "Tick the box to confirm you have written permission to publish this."),
});

export async function addTestimonial(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(addSchema, form);
  if (failure) return failure;
  const { error } = await createAdminClient().from("site_testimonials").insert({
    quote: data.quote, attribution: data.attribution, relation: data.relation, permission_on_file: true, is_published: true,
  });
  if (error) return fail(notSetUp(error) ? NOT_SET_UP : "The feedback couldn’t be saved. Please try again.", values);
  return done("Feedback added. It is now on the home and counselling pages.");
}

export async function setTestimonialVisible(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({ id: uuidField, visible: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("That feedback couldn’t be found.");
  const { data, error } = await createAdminClient().from("site_testimonials")
    .update({ is_published: parsed.data.visible === "true" }).eq("id", parsed.data.id).select("id");
  if (error || !data?.length) return fail("The change couldn’t be saved.");
  return done(parsed.data.visible === "true" ? "Shown on the website." : "Hidden from the website.");
}

export async function deleteTestimonial(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuidField.safeParse(form.get("id"));
  if (!id.success) return fail("That feedback couldn’t be found.");
  const { error } = await createAdminClient().from("site_testimonials").delete().eq("id", id.data);
  if (error) return fail("It couldn’t be deleted.");
  return done("Feedback deleted.");
}
