import { appJson, appRoute } from "@/lib/app-api";
import { upiReference } from "@/lib/upi";

export const dynamic = "force-dynamic";

type Claim = {
  id: string; utr: string; proof_path: string | null; status: "pending" | "approved" | "rejected";
  reject_reason: string; outcome: string | null; created_at: string; reviewed_at: string | null;
  payment: { description: string; amount_paise: number; razorpay_order_id: string };
  student: { id: string; full_name: string; email: string; phone: string };
};

const SELECT = "id, utr, proof_path, status, reject_reason, outcome, created_at, reviewed_at, payment:payments(description, amount_paise, razorpay_order_id), student:profiles!user_id(id, full_name, email, phone)";

/** Payments students say they sent by UPI: the ones waiting for her check, and the last few she dealt with. */
export const GET = appRoute({}, async ({ db }) => {
  const [waiting, recent] = await Promise.all([
    db.from("upi_claims").select(SELECT).eq("status", "pending").order("created_at", { ascending: true }),
    db.from("upi_claims").select(SELECT).neq("status", "pending").order("reviewed_at", { ascending: false }).limit(15),
  ]);
  if (waiting.error) throw new Error(waiting.error.message);
  if (recent.error) throw new Error(recent.error.message);
  const pending = waiting.data as unknown as Claim[];
  const reviewed = recent.data as unknown as Claim[];

  // screenshots are private: each is shown through a link that expires in ten minutes
  const paths = pending.map((c) => c.proof_path).filter((p): p is string => Boolean(p));
  const signed = paths.length ? await db.storage.from("payment-proofs").createSignedUrls(paths, 600) : { data: [] };
  const proofUrl = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));

  const shape = (c: Claim) => ({
    id: c.id,
    amountPaise: c.payment.amount_paise,
    description: c.payment.description,
    utr: c.utr,
    note: upiReference(c.payment.razorpay_order_id),
    sentAt: c.created_at,
    proofUrl: c.proof_path ? proofUrl.get(c.proof_path) ?? null : null,
    student: { name: c.student.full_name || c.student.email, email: c.student.email, phone: c.student.phone },
  });

  return appJson({
    waiting: pending.map(shape),
    recent: reviewed.map((c) => ({
      ...shape(c), proofUrl: null, status: c.status, refundDue: c.outcome === "needs_refund", rejectReason: c.reject_reason, reviewedAt: c.reviewed_at,
    })),
  });
});
