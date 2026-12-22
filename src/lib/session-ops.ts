import "server-only";
import { after } from "next/server";
import { allRows } from "@/lib/all-rows";
import { addDays, dayStart, istDay } from "@/lib/calendar-core";
import { getClosures } from "@/lib/data/availability";
import { syncSlots } from "@/lib/google-calendar";
import { notifySessionCancelled, notifySessionMoved } from "@/lib/notify";
import type { Outcome } from "@/lib/review";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Moving and cancelling a student's paid session. The admin calendar (Server Actions) and the
 * phone app (API routes) both call these, so they follow the same rules. Callers check that the
 * person is an admin first.
 */

export type FreeTime = { id: string; startsAt: string };
export type Moved = Outcome & { startsAt?: string; fromSlot?: string };

type SlotRow = { id: string; starts_at: string; ends_at: string; capacity: number; bookings: { status: string; hold_expires_at: string | null }[] };

/**
 * Free times a confirmed session can move to: the same service, open, not full, in the future,
 * and not on an off day or in unavailable hours. Null if the session can no longer be moved.
 */
export async function freeTimesFor(bookingId: string): Promise<FreeTime[] | null> {
  const db = createAdminClient();
  const booking = await db.from("counselling_bookings")
    .select("status, slot_id, slot:counselling_slots(service_id, starts_at)").eq("id", bookingId).maybeSingle();
  if (booking.error) throw new Error(booking.error.message);
  const slot = booking.data?.slot as unknown as { service_id: string; starts_at: string } | null | undefined;
  if (!booking.data || booking.data.status !== "confirmed" || !slot) return null;
  const currentSlot = booking.data.slot_id as string;

  const now = new Date();
  const nowIso = now.toISOString();
  const today = istDay(now);
  // at least 30 days ahead, and always 30 days past the session being moved
  const base = istDay(slot.starts_at) > addDays(today, 30) ? istDay(slot.starts_at) : addDays(today, 30);
  const horizon = dayStart(addDays(base, 30)).toISOString();

  const [closures, rows] = await Promise.all([
    getClosures(db),
    allRows<SlotRow>((first, last) => db.from("counselling_slots")
      .select("id, starts_at, ends_at, capacity, bookings:counselling_bookings(status, hold_expires_at)")
      .eq("service_id", slot.service_id).eq("status", "open").gt("starts_at", nowIso).lt("starts_at", horizon)
      .order("starts_at").order("id").range(first, last)),
  ]);
  if (rows.error) throw new Error(rows.error.message);

  return rows.data
    .filter((row) => row.id !== currentSlot)
    .filter((row) => row.bookings.filter((b) => b.status === "confirmed" || (b.status === "held" && b.hold_expires_at && b.hold_expires_at > nowIso)).length < row.capacity)
    .filter((row) => !closures.closed({ startsAt: row.starts_at, endsAt: row.ends_at }))
    .map((row) => ({ id: row.id, startsAt: row.starts_at }));
}

const MOVE_ERRORS: Record<string, string> = {
  unavailable: "That time is no longer free. Choose another.",
  not_confirmed: "This session can’t be moved any more. Refresh the page.",
  different_service: "Choose a time for the same service.",
  already_booked: "The student already has a session at that time.",
  full: "That time is full. Choose another.",
};

/** Moves a confirmed session to another open time, then emails the student. */
export async function moveBooking(bookingId: string, slotId: string): Promise<Moved> {
  const db = createAdminClient();
  const before = await db.from("counselling_bookings").select("slot_id, slot:counselling_slots(starts_at)").eq("id", bookingId).maybeSingle();
  if (!before.data) return { ok: false, message: "Booking not found." };
  const previousStart = (before.data.slot as unknown as { starts_at: string } | null)?.starts_at ?? null;

  const { data, error } = await db.rpc("reschedule_booking", { p_booking_id: bookingId, p_new_slot_id: slotId });
  if (error) return { ok: false, message: "The session couldn’t be moved. Please try again." };
  if (data.result !== "ok") return { ok: false, message: MOVE_ERRORS[data.result] ?? "The session couldn’t be moved." };

  const moved = await db.from("counselling_slots").select("starts_at").eq("id", slotId).single();
  const oldSlot = before.data.slot_id as string;
  after(() => syncSlots([slotId, oldSlot]));
  after(() => notifySessionMoved(bookingId, previousStart, "kites"));
  return { ok: true, message: "Session moved. The student is being told by email.", startsAt: moved.data?.starts_at, fromSlot: oldSlot };
}

/** Cancels a student's confirmed session because the counsellor can't take it, and puts any payment on the refund list. */
export async function cancelSession(bookingId: string): Promise<Outcome> {
  const db = createAdminClient();
  const { data, error } = await db.from("counselling_bookings")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), hold_expires_at: null })
    .eq("id", bookingId).eq("status", "confirmed").select("slot_id");
  if (error || !data.length) return { ok: false, message: "This booking can’t be cancelled." };
  const refund = await db.from("payments")
    .update({ status: "needs_refund", failure_reason: "Session cancelled by Kitez" })
    .eq("booking_id", bookingId).eq("status", "paid").select("id");
  after(() => syncSlots(data.map((b) => b.slot_id)));
  after(() => notifySessionCancelled(bookingId));
  return {
    ok: true,
    message: refund.data?.length ? "Session cancelled. It is listed under Revenue, Refund due." : "Session cancelled.",
  };
}
