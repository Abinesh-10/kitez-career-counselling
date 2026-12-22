import { FAQ } from "@/content/faq";
import { brand } from "@/lib/brand";
import { getContact, getCounsellor } from "@/lib/data/site-content";
import { publicEnv } from "@/lib/env";

/**
 * A plain-text summary of the site for AI assistants (the llms.txt convention).
 * It only repeats what the public pages already say, and lists contact details
 * only once the counsellor has saved them in Admin → Profile and contact.
 */
export async function GET() {
  const site = publicEnv.siteUrl.replace(/\/$/, "");
  const [contact, counsellor] = await Promise.all([getContact(), getCounsellor()]);
  const credentials = counsellor.qualificationList.length ? `, ${counsellor.qualificationList.join(", ")}` : "";
  const lines = [
    `# ${brand.fullName}`,
    "",
    `> Online career counselling for Class 8–12 students and their parents across Tamil Nadu, from Erode. One-to-one counselling, group counselling, career aptitude assessment and admission guidance with ${counsellor.name}${credentials}.`,
    "",
    "Kitez is based in Erode, Tamil Nadu. Counselling is offered online. Fees are shown on each session before payment, and bookings are confirmed after payment is verified.",
    "",
    "## Main pages",
    `- [Career counselling and booking](${site}/counselling): one-to-one, group and aptitude assessment sessions, with answers to common questions`,
    `- [Explore careers](${site}/explore-careers): careers after Class 12 in PCM, PCB and Design`,
    `- [Student workbooks](${site}/resources): free printable workbooks`,
    `- [Contact](${site}/contact): enquiries and contact details`,
    `- [Refunds and cancellations](${site}/refund-policy)`,
    `- [Delivery of videos and sessions](${site}/delivery)`,
    `- [Privacy policy](${site}/privacy)`,
    "",
    "## Common questions",
    ...FAQ.flatMap(({ question, answer }) => [`### ${question}`, answer, ""]),
  ];

  const details = [
    contact.phone && `- Phone: ${contact.phone}`,
    contact.email && `- Email: ${contact.email}`,
    contact.address && `- Address: ${contact.address}`,
    contact.hours && `- Hours: ${contact.hours}`,
  ].filter(Boolean);
  if (details.length) lines.push("## Contact", ...details, "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
