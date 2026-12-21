import Link from "next/link";
import { Notice } from "@/components/ui";
import { isPolicySlug } from "@/lib/policies";
import { isSavedKey, SAVED_MESSAGES } from "@/lib/saved";

const PUBLIC_PATH = { privacy: "/privacy", terms: "/terms", "refund-policy": "/refund-policy", delivery: "/delivery" } as const;

/**
 * The "your change is saved" message shown after the admin saves a website page.
 * Shows nothing unless the address carries a known key.
 */
export function SavedNotice({ saved, page }: { saved?: string; page?: string }) {
  if (!isSavedKey(saved)) return null;
  const policy = isPolicySlug(page) ? page : null;
  const target = policy ? PUBLIC_PATH[policy] : saved === "policy-reset" ? null : "/";
  return (
    <Notice tone="success" className="mb-8">
      <p className="font-bold">Saved</p>
      <p>{SAVED_MESSAGES[saved]}</p>
      {target && (
        <p className="mt-2">
          <Link href={target} target="_blank" className="text-link font-semibold">
            {policy ? "View this page on the website" : "View the website"}
          </Link>
        </p>
      )}
    </Notice>
  );
}
