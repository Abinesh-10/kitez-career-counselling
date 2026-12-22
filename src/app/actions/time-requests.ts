"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireAdmin, requireUser } from "@/lib/auth";
import { parseForm, uuidField, type ActionState } from "@/lib/forms";
import { notifyTimeRequested } from "@/lib/notify";
import { approveRequest, declineRequest } from "@/lib/review";
import { checkRequestedTime, overlapsOwnBooking, REQUEST_MAX_PENDING, type HeldOrBooked } from "@/lib/time-request";
import { createAdminClient } from "@/lib/supabase/admin";

// Server Actions are public HTTP endpoints: students act on their own requests, admins on any.

const refresh = () => {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");
};

const requestSchema = z.object({
  serviceId: uuidField,
  day: z.string({ error: "Choose a day." }).regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a day."),
  time: z.string({ error: "Choose a time." }).regex(/^\d{2}:\d{2}$/, "Choose a time."),
  note: z.string().trim().max(1000, "Please keep the note under 1000 characters.").default(""),
});

/** A student asks for a time that isn't listed. Nothing is booked; the counsellor decides. */
export async function requestTime(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireUser("/counselling");
  const { data, failure } = parseForm(requestSchema, form);
  if (!data) return failure;

  const db = createAdminClient();
  const { data: service } = await db.from("counselling_services")
    .select("id, title, type, duration_minutes, is_active").eq("id", data.serviceId).maybeSingle();
  if (!service || !service.is_active || service.type !== "individual") {
    return { ok: false, message: "Times can only be requested for one-to-one sessions." };
  }
  const checked = checkRequestedTime(data.day, data.time, service.duration_minutes);
  if (!checked.ok) return { ok: false, message: checked.message, errors: { day: checked.message } };

  const startsAt = checked.startsAt;
  const endsAt = new Date(Date.parse(startsAt) + service.duration_minutes * 60_000).toISOString();
  const { data: off, error: offError } = await db.rpc("is_day_off", { p_starts: startsAt, p_ends: endsAt });
  if (offError) throw new Error(offError.message);
  if (off) return { ok: false, message: "Kitez isn’t available then. Please choose another day or time.", errors: { day: "Not available." } };

  // a time the student already holds or has booked (or one that overlaps it) needs no request
  const { data: mine, error: mineError } = await db.from("counselling_bookings")
    .select("status, hold_expires_at, slot:counselling_slots(starts_at, ends_at, status)")
    .eq("user_id", viewer.id).in("status", ["held", "confirmed"]);
  if (mineError) throw new Error(mineError.message);
  if (overlapsOwnBooking((mine ?? []) as HeldOrBooked[], startsAt, endsAt)) return { ok: false, message: "You already have a session at or around that time. Check My bookings, or choose another time.", errors: { day: "Already booked." } };

  const { count } = await db.from("time_requests").select("id", { count: "exact", head: true })
    .eq("user_id", viewer.id).eq("status", "pending").gt("starts_at", new Date().toISOString());
  if ((count ?? 0) >= REQUEST_MAX_PENDING) {
    return { ok: false, message: `You already have ${REQUEST_MAX_PENDING} requests waiting. Please wait for an answer, or cancel one in My bookings.` };
  }

  const { error } = await db.from("time_requests").insert({
    user_id: viewer.id, service_id: service.id, starts_at: startsAt, student_note: data.note,
  });
  if (error?.code === "23505") return { ok: false, message: "You have already asked for that time. Kitez will reply soon." };
  if (error?.code === "PGRST205" || error?.code === "42P01") return { ok: false, message: "Asking for another time isn’t switched on yet. Please choose a listed time, or contact Kitez." };
  if (error) throw new Error(error.message);

  refresh();
  after(() => notifyTimeRequested({ student: viewer.fullName || viewer.email, service: service.title, startsAt, note: data.note }));
  return { ok: true, message: "Request sent. It isn’t booked yet: Kitez will look at it and tell you by email, and you can see it in My bookings." };
}

export async function cancelTimeRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireUser("/dashboard/bookings");
  const id = uuidField.safeParse(form.get("id"));
  if (!id.success) return { ok: false, message: "Request not found." };
  const { data, error } = await createAdminClient().from("time_requests")
    .update({ status: "cancelled", decided_at: new Date().toISOString() })
    .eq("id", id.data).eq("user_id", viewer.id).eq("status", "pending").select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) return { ok: false, message: "This request has already been answered." };
  refresh();
  return { ok: true, message: "Request cancelled." };
}

// ── The counsellor ──────────────────────────────────────────

const decisionSchema = z.object({ id: uuidField, reply: z.string().trim().max(500, "Please keep the message under 500 characters.").default("") });

export async function approveTimeRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, failure } = parseForm(decisionSchema, form);
  if (!data) return failure;
  const outcome = await approveRequest(data.id, data.reply);
  if (outcome.ok) {
    refresh();
    revalidatePath("/counselling");
  }
  return outcome;
}

export async function declineTimeRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, failure } = parseForm(decisionSchema, form);
  if (!data) return failure;
  const outcome = await declineRequest(data.id, data.reply);
  if (outcome.ok) refresh();
  return outcome;
}
