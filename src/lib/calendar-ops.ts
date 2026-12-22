import "server-only";
import { after } from "next/server";
import { addDays, dayRange, dayStart, isDay, istDay } from "@/lib/calendar-core";
import { syncOffDays, syncPeriods } from "@/lib/google-calendar";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Outcome } from "@/lib/review";

/**
 * Off days and unavailable hours, in one place. The admin website (Server Actions) and the phone
 * app (API routes) both call these, so they follow the same rules. Callers check admin first.
 */

export const MAX_OFF_DAYS = 92;

export type OffResult = Outcome & { invalid?: "from" | "to" };

export async function markOffDays(from: string, toInput: string | undefined, note: string): Promise<OffResult> {
  const to = toInput || from;
  if (!isDay(from)) return { ok: false, invalid: "from", message: "Choose a date." };
  if (from < istDay(new Date())) return { ok: false, invalid: "from", message: "Choose today or a later date." };
  const days = dayRange(from, to, MAX_OFF_DAYS);
  if (!days) return { ok: false, invalid: "to", message: `The last day must not be before the first, and at most ${MAX_OFF_DAYS} days.` };

  const db = createAdminClient();
  const { error } = await db.from("closed_days").upsert(days.map((day) => ({ day, note })));
  if (error) return { ok: false, message: "The days couldn’t be marked off." };
  after(() => syncOffDays(days));

  // existing appointments are never cancelled automatically: report them instead
  const affected = await db
    .from("counselling_bookings")
    .select("id, slot:counselling_slots!inner(starts_at, status)", { count: "exact", head: true })
    .eq("status", "confirmed").eq("slot.status", "open")
    .gte("slot.starts_at", dayStart(from).toISOString())
    .lt("slot.starts_at", dayStart(addDays(to, 1)).toISOString());

  const done = `${days.length === 1 ? "Day" : `${days.length} days`} marked off. No new bookings can be made.`;
  if (affected.error) return { ok: true, message: `${done} Check the calendar for existing appointments.` };
  if (affected.count) {
    return {
      ok: true,
      message: `${done} ${affected.count} confirmed ${affected.count === 1 ? "booking is" : "bookings are"} still on ${days.length === 1 ? "this day" : "these days"}: reschedule or cancel in Bookings, and tell the students.`,
    };
  }
  return { ok: true, message: done };
}

export async function reopenOffDay(day: string): Promise<Outcome> {
  if (!isDay(day)) return { ok: false, message: "Invalid date." };
  const { error } = await createAdminClient().from("closed_days").delete().eq("day", day);
  if (error) return { ok: false, message: "The day couldn’t be reopened." };
  after(() => syncOffDays([day]));
  return { ok: true, message: "Day reopened. Open slots on it can be booked again." };
}

export async function reopenHours(id: string): Promise<Outcome> {
  const { error } = await createAdminClient().from("closed_periods").delete().eq("id", id);
  if (error) return { ok: false, message: "The hours couldn’t be reopened." };
  after(() => syncPeriods([id]));
  return { ok: true, message: "Hours reopened. Open slots in them can be booked again." };
}
