import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getPolicy } from "@/lib/data/site-content";

export const metadata: Metadata = { title: "Delivery of videos and sessions", robots: { index: false } };

// The wording is edited by the counsellor in Admin → Policy pages; src/content/policies.ts holds the original.
export default async function DeliveryPage() {
  const policy = await getPolicy("delivery");
  return <LegalPage path="/delivery" title={policy.title} summary={policy.summary} sections={policy.sections} draft={policy.draft} />;
}
