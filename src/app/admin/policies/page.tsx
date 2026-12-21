import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage, Table } from "@/components/admin-ui";
import { SavedNotice } from "@/components/saved-notice";
import { DEFAULT_POLICIES } from "@/content/policies";
import { getPolicyDraft } from "@/lib/data/site-content";
import { POLICY_SLUGS } from "@/lib/policies";

export const metadata: Metadata = { title: "Policy pages" };

export default async function Policies({ searchParams }: { searchParams: Promise<{ saved?: string; page?: string }> }) {
  const { saved, page } = await searchParams;
  const drafts = await Promise.all(POLICY_SLUGS.map((slug) => getPolicyDraft(slug)));
  return (
    <AdminPage
      title="Policy pages"
      intro="The Privacy, Terms, Refunds and Delivery pages. Edit the wording here, and turn off the “Draft for approval” notice once you are happy with a page."
    >
      <SavedNotice saved={saved} page={page} />
      <Table head={["Page", "Wording", "Notice on the page", ""]} empty="" count={POLICY_SLUGS.length}>
        {POLICY_SLUGS.map((slug, index) => (
          <tr key={slug}>
            <td className="font-semibold">{DEFAULT_POLICIES[slug].title}</td>
            <td>{drafts[index].edited ? "Edited by you" : "Original wording"}</td>
            <td>{drafts[index].draft ? "“Draft for approval” is showing" : "Published"}</td>
            <td className="text-right"><Link href={`/admin/policies/${slug}`} className="text-link">Edit</Link></td>
          </tr>
        ))}
      </Table>
    </AdminPage>
  );
}
