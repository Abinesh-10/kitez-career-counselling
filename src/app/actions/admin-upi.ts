"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { parseForm, uuidField, type ActionState } from "@/lib/forms";
import { reviewUpi } from "@/lib/review";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUpiId } from "@/lib/upi";

// Server Actions are public HTTP endpoints: every export starts with requireAdmin().

const done = (message: string): ActionState => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};
const fail = (message: string, values?: Record<string, string>): ActionState => ({ ok: false, message, values });

export async function reviewUpiClaim(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = z.object({
    claimId: uuidField, intent: z.enum(["approve", "reject"]), reason: z.string().trim().max(500).default(""),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Invalid request.");
  const { claimId, intent, reason } = parsed.data;
  const outcome = await reviewUpi(admin.id, claimId, intent === "approve", reason);
  return outcome.ok ? done(outcome.message) : fail(outcome.message);
}

export async function saveUpiSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(z.object({
    upiId: z.string().trim().max(100).refine((value) => value === "" || isUpiId(value), "Enter a UPI ID like name@bank, or leave it blank to turn this off."),
    payeeName: z.string().trim().max(100),
  }), form);
  if (failure) return failure;
  const { error } = await createAdminClient().from("app_settings")
    .update({ upi_id: data.upiId, upi_payee_name: data.payeeName }).eq("id", true);
  return error ? fail("The UPI details couldn’t be saved.", values) : { ...done(data.upiId ? "UPI payments are on." : "UPI payments are off."), values };
}
