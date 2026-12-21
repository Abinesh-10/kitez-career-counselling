import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getPolicy } from "@/lib/data/site-content";

export const metadata: Metadata = { title: "Refunds and cancellations", robots: { index: false } };

// The wording is edited by the counsellor in Admin → Policy pages. The time limits in the original wording are proposals.
export default async function RefundPolicyPage() {
  const policy = await getPolicy("refund-policy");
  return <LegalPage path="/refund-policy" title={policy.title} summary={policy.summary} sections={policy.sections} draft={policy.draft} />;
}
