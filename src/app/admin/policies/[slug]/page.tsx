import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resetPolicy, savePolicy } from "@/app/actions/admin-site";
import { AdminPage } from "@/components/admin-ui";
import { ActionForm, Checkbox, Field, SubmitButton } from "@/components/form";
import { Notice } from "@/components/ui";
import { getPolicyDraft } from "@/lib/data/site-content";
import { isPolicySlug } from "@/lib/policies";

export const metadata: Metadata = { title: "Edit policy page" };

const PUBLIC_PATH = { privacy: "/privacy", terms: "/terms", "refund-policy": "/refund-policy", delivery: "/delivery" } as const;

export default async function EditPolicy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPolicySlug(slug)) notFound();
  const policy = await getPolicyDraft(slug);

  return (
    <AdminPage
      title={policy.title}
      intro="Edit the wording below. Check it with a legal adviser before you turn off the draft notice."
      actions={<Link href={PUBLIC_PATH[slug]} className="btn btn-outline btn-sm" target="_blank">View the page</Link>}
    >
      <div className="max-w-3xl">
        <Notice tone="info" className="mb-6">
          <strong>How to write it.</strong> A line starting with <code>##</code> is a heading. A line starting with <code>-</code> is a bullet point.
          Any other line is a normal paragraph. Inside a heading, paragraphs are shown first, then the bullet points.
        </Notice>
        <ActionForm action={savePolicy}>
          <input type="hidden" name="slug" value={slug} />
          <Field name="summary" label="One-line summary under the title" defaultValue={policy.summary} required />
          <Field name="body" label="The page" as="textarea" rows={28} defaultValue={policy.body} required />
          <Checkbox name="draft" label="Show the “Draft for approval” notice at the top of this page" defaultChecked={policy.draft} />
          <SubmitButton pendingLabel="Saving…">Save this page</SubmitButton>
        </ActionForm>

        {policy.edited && (
          <div className="mt-10 border-t border-line pt-6">
            <h2 className="text-lg font-bold">Start again</h2>
            <p className="mb-4 mt-1 text-sm leading-6 text-muted">Throws away your edits to this page and brings back the original wording.</p>
            <ActionForm action={resetPolicy} confirm="Throw away your changes to this page and go back to the original wording?">
              <input type="hidden" name="slug" value={slug} />
              <SubmitButton className="btn btn-outline" pendingLabel="Resetting…">Reset to the original wording</SubmitButton>
            </ActionForm>
          </div>
        )}
      </div>
    </AdminPage>
  );
}
