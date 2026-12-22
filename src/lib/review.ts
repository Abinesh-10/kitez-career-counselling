import "server-only";
import { after } from "next/server";
import { getUpiSettings } from "@/lib/data/upi";
import { isRazorpayConfigured } from "@/lib/env.server";
import { syncPaymentSlot } from "@/lib/google-calendar";
import { notifyBookingConfirmed, notifyTimeDecision } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The counsellor's decisions, in one place. The admin website (Server Actions) and the phone
 * app (API routes) both call these, so they always follow the same rules. Callers check that
 * the person is an admin first.
 */

export type Outcome = { ok: boolean; message: string };

const UPI_MESSAGES: Record<string, string> = {
  already_reviewed: "Someone has already dealt with this claim.",
  not_found: "That claim no longer exists.",
  unknown_order: "That payment no longer exists.",
};

export async function reviewUpi(adminId: string, claimId: string, approve: boolean, reason: string): Promise<Outcome> {
  if (!approve && !reason) return { ok: false, message: "Say why you are rejecting it. The student will see this." };
  const { data, error } = await createAdminClient().rpc("review_upi_claim", {
    p_claim_id: claimId, p_admin: adminId, p_approve: approve, p_reason: reason,
  });
  if (error) return { ok: false, message: "The claim couldn’t be updated. Try again." };

  if (data.result === "fulfilled" || data.result === "needs_refund") {
    const orderId = data.order_id as string;
    after(() => syncPaymentSlot("razorpay_order_id", orderId));
    after(() => notifyBookingConfirmed("razorpay_order_id", orderId));
    return {
      ok: true,
      message: data.result === "fulfilled"
        ? "Approved. The student now has access."
        : "Approved, but the item is no longer available (the seat was taken or they already own it). Refund the student by UPI and let them know.",
    };
  }
  if (data.result === "rejected") return { ok: true, message: "Rejected. The student can send the right details again." };
  return { ok: false, message: UPI_MESSAGES[data.result] ?? "The claim couldn’t be updated." };
}

const APPROVE_REFUSALS: Record<string, string> = {
  not_pending: "This request has already been answered.",
  unavailable: "This session type is no longer offered, so it can’t be approved.",
  past: "That time has already passed. Decline it, or ask the student for another time.",
  day_off: "That day is marked off. Decline it, or remove the off day first.",
  busy: "You already have something at that time.",
  full: "Someone else has that time.",
  time_clash: "The student already has a session that overlaps it.",
  too_many_holds: "The student has two other unpaid times waiting. Ask them to finish one first.",
};

export async function approveRequest(id: string, reply: string): Promise<Outcome> {
  // approving holds the time and tells the student to pay, so there must be a way to pay
  if (!isRazorpayConfigured() && !(await getUpiSettings())) {
    return { ok: false, message: "Nobody can pay yet, so the time would be held for nothing. Turn on UPI in Settings (or connect Razorpay) first, or decline and arrange it by message." };
  }
  const db = createAdminClient();
  const { data: result, error } = await db.rpc("approve_time_request", { p_request_id: id, p_hold_hours: 48 });
  if (error) throw new Error(error.message);
  if (result.result !== "ok") return { ok: false, message: APPROVE_REFUSALS[result.result] ?? "This request can’t be approved." };
  if (reply) await db.from("time_requests").update({ admin_reply: reply }).eq("id", id);
  after(() => notifyTimeDecision(id));
  return { ok: true, message: "Approved. The time is held for the student for 48 hours, and they have been told to pay." };
}

export async function declineRequest(id: string, reply: string): Promise<Outcome> {
  const { data: rows, error } = await createAdminClient().from("time_requests")
    .update({ status: "declined", admin_reply: reply, decided_at: new Date().toISOString() })
    .eq("id", id).eq("status", "pending").select("id");
  if (error) throw new Error(error.message);
  if (!rows?.length) return { ok: false, message: "This request has already been answered." };
  after(() => notifyTimeDecision(id));
  return { ok: true, message: "Declined. The student has been told." };
}
