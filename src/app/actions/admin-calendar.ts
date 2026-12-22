"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { isDay, istDay } from "@/lib/calendar-core";
import { istLocalToIso } from "@/lib/format";
import { parseForm, type ActionState } from "@/lib/forms";
import { syncOffDays, syncPeriods, syncSlots, syncWeekly } from "@/lib/google-calendar";
import { isGoogleCalendarConfigured } from "@/lib/env.server";
import { markOffDays, reopenOffDay } from "@/lib/calendar-ops";
import { cancelSession, moveBooking } from "@/lib/session-ops";
import { createAdminClient } from "@/lib/supabase/admin";

// Server Actions are public HTTP endpoints: every export starts with requireAdmin().

const offSchema = z.object({
  from: z.string().refine(isDay, "Choose a date."),
  to: z.string().optional(),
  note: z.string().trim().max(200, "Keep the note under 200 characters."),
});

export async function markDaysOff(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(offSchema, form);
  if (failure) return failure;
  const result = await markOffDays(data.from, data.to, data.note);
  if (result.invalid) return { ok: false, message: "Please check the highlighted fields.", errors: { [result.invalid]: result.message }, values };
  if (!result.ok) return { ok: false, message: result.message, values };
  revalidatePath("/", "layout");
  return { ok: true, message: result.message };
}

export async function reopenDay(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const result = await reopenOffDay(String(form.get("day") ?? ""));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

const periodSchema = z.object({
  day: z.string().refine(isDay, "Choose a date."),
  from: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time."),
  to: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time."),
  note: z.string().trim().max(200, "Keep the note under 200 characters."),
});

/** The counsellor is free on a date but not between two times. */
export async function markTimeOff(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(periodSchema, form);
  if (failure) return failure;
  const invalid = (field: string, message: string): ActionState =>
    ({ ok: false, message: "Please check the highlighted fields.", errors: { [field]: message }, values });

  const startsAt = istLocalToIso(`${data.day}T${data.from}`);
  const endsAt = istLocalToIso(`${data.day}T${data.to}`);
  if (!startsAt || !endsAt) return invalid("day", "Choose a valid date and times.");
  if (endsAt <= startsAt) return invalid("to", "The end time must be after the start time.");
  if (endsAt <= new Date().toISOString()) return invalid("day", "Choose hours that haven’t passed yet.");

  const db = createAdminClient();
  const { data: row, error } = await db.from("closed_periods")
    .insert({ starts_at: startsAt, ends_at: endsAt, note: data.note }).select("id").single();
  if (error) return { ok: false, message: "The hours couldn’t be marked unavailable.", values };
  revalidatePath("/", "layout");
  after(() => syncPeriods([row.id]));

  const affected = await db
    .from("counselling_bookings")
    .select("id, slot:counselling_slots!inner(starts_at, ends_at, status)", { count: "exact", head: true })
    .eq("status", "confirmed").eq("slot.status", "open")
    .lt("slot.starts_at", endsAt).gt("slot.ends_at", startsAt);
  const done = "Those hours are marked unavailable. No new bookings can be made in them.";
  if (affected.error) return { ok: true, message: `${done} Check “Students to look after” for existing appointments.` };
  if (affected.count) {
    return {
      ok: true,
      message: `${done} ${affected.count} confirmed ${affected.count === 1 ? "booking falls" : "bookings fall"} in these hours. See “Students to look after” above to move or cancel ${affected.count === 1 ? "it" : "them"}.`,
    };
  }
  return { ok: true, message: done };
}

export async function reopenPeriod(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, message: "Invalid entry." };
  const { error } = await createAdminClient().from("closed_periods").delete().eq("id", id.data);
  if (error) return { ok: false, message: "The hours couldn’t be reopened." };
  revalidatePath("/", "layout");
  after(() => syncPeriods([id.data]));
  return { ok: true, message: "Hours reopened. Open slots in them can be booked again." };
}

/** Moves a booked session to another open time, then shows the counsellor how to tell the student. */
export async function moveSession(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({ bookingId: z.string().uuid(), slotId: z.string().uuid() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Choose a new day and time." };
  const moved = await moveBooking(parsed.data.bookingId, parsed.data.slotId);
  if (!moved.ok) return moved;
  revalidatePath("/", "layout");
  const day = istDay(moved.startsAt ?? new Date());
  redirect(`/admin/calendar?month=${day.slice(0, 7)}&day=${day}&moved=${parsed.data.bookingId}&from=${encodeURIComponent(moved.fromSlot ?? "")}`);
}

/** Cancels a student's session because the counsellor can't take it, and puts any payment on the refund list. */
export async function cancelForRefund(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = z.string().uuid().safeParse(form.get("bookingId"));
  if (!id.success) return { ok: false, message: "Invalid booking." };
  const outcome = await cancelSession(id.data);
  if (outcome.ok) revalidatePath("/", "layout");
  return outcome;
}

/** Repairs Google Calendar after a missed update. */
export async function syncCalendarNow(): Promise<ActionState> {
  await requireAdmin();
  if (!isGoogleCalendarConfigured()) return { ok: false, message: "Google Calendar isn’t connected." };
  const db = createAdminClient();
  const [slots, off, away, weekly] = await Promise.all([
    db.from("counselling_slots")
      .select("id, bookings:counselling_bookings!inner(id)")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .limit(200),
    db.from("closed_days").select("day").gte("day", istDay(new Date())).order("day").limit(400),
    db.from("closed_periods").select("id").gte("ends_at", new Date().toISOString()).order("starts_at").limit(400),
    db.from("weekly_closures").select("id"),
  ]);
  if (slots.error || off.error || away.error || weekly.error) return { ok: false, message: "The sessions and off days couldn’t be read." };
  if (!slots.data.length && !off.data.length && !away.data.length && !weekly.data.length) return { ok: true, message: "There are no upcoming sessions, off days or unavailable hours to send." };

  const [sessions, days, hours, repeats] = await Promise.all([
    syncSlots(slots.data.map((slot) => slot.id)),
    syncOffDays(off.data.map((row) => row.day)),
    syncPeriods(away.data.map((row) => row.id)),
    syncWeekly(weekly.data.map((row) => row.id)),
  ]);
  const failed = sessions.failed + days.failed + hours.failed + repeats.failed;
  const total = slots.data.length + off.data.length + away.data.length + weekly.data.length;
  return failed
    ? { ok: false, message: `${failed} of ${total} items couldn’t be updated. Check the Google settings and calendar sharing.` }
    : { ok: true, message: `Sent ${slots.data.length} ${slots.data.length === 1 ? "session" : "sessions"}, ${off.data.length} off ${off.data.length === 1 ? "day" : "days"} ${away.data.length} unavailable ${away.data.length === 1 ? "period" : "periods"} and ${weekly.data.length} weekly ${weekly.data.length === 1 ? "rule" : "rules"}. Google Calendar is up to date.` };
}

const weeklySchema = z.object({
  weekday: z.coerce.number().int().min(1, "Choose a day.").max(7, "Choose a day."),
  span: z.enum(["day", "hours"]),
  from: z.string().optional(),
  to: z.string().optional(),
  note: z.string().trim().max(200, "Keep the note under 200 characters."),
});

/** Unavailable every week: a whole weekday, or some hours of it. */
export async function addWeekly(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, values, failure } = parseForm(weeklySchema, form);
  if (failure) return failure;
  const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
  let from = "00:00";
  let to = "24:00";
  if (data.span === "hours") {
    if (!data.from || !clock.test(data.from)) return { ok: false, message: "Please check the highlighted fields.", errors: { from: "Choose a start time." }, values };
    if (!data.to || !clock.test(data.to)) return { ok: false, message: "Please check the highlighted fields.", errors: { to: "Choose an end time." }, values };
    if (data.to <= data.from) return { ok: false, message: "Please check the highlighted fields.", errors: { to: "The end time must be after the start time." }, values };
    from = data.from;
    to = data.to;
  }
  const db = createAdminClient();
  const { data: row, error } = await db.from("weekly_closures")
    .insert({ weekday: data.weekday, from_time: from, to_time: to, note: data.note }).select("id").single();
  if (error) return { ok: false, message: "The weekly time couldn’t be saved.", values };
  revalidatePath("/", "layout");
  after(() => syncWeekly([row.id]));
  return { ok: true, message: "Saved. This repeats every week. Check “Students to look after” for sessions already booked at these times." };
}

export async function removeWeekly(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, message: "Invalid entry." };
  const { error } = await createAdminClient().from("weekly_closures").delete().eq("id", id.data);
  if (error) return { ok: false, message: "It couldn’t be removed." };
  revalidatePath("/", "layout");
  after(() => syncWeekly([id.data]));
  return { ok: true, message: "Removed. Those times can be booked again." };
}
