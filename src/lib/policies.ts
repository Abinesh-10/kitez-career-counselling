/**
 * Policy pages are edited as plain text so the counsellor needs no special tool:
 *
 *   ## Heading          starts a section
 *   A normal line       is a paragraph
 *   - A line like this  is a bullet point
 *
 * Inside a section, paragraphs are shown first, then the bullets.
 */
export type LegalSection = { title: string; paragraphs?: string[]; points?: string[] };

export const POLICY_SLUGS = ["privacy", "terms", "refund-policy", "delivery"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];
export const isPolicySlug = (value: unknown): value is PolicySlug => POLICY_SLUGS.includes(value as PolicySlug);

export const MAX_POLICY_CHARS = 40_000;
const MAX_SECTIONS = 40;
const MAX_TITLE = 120;
const MAX_LINE = 2_000;

export function sectionsToText(sections: LegalSection[]) {
  return sections
    .map((section) => [
      `## ${section.title}`,
      ...(section.paragraphs ?? []),
      ...(section.points ?? []).map((point) => `- ${point}`),
    ].join("\n"))
    .join("\n\n");
}

export type ParsedPolicy = { ok: true; sections: LegalSection[] } | { ok: false; error: string };

export function parsePolicyText(text: string): ParsedPolicy {
  if (text.length > MAX_POLICY_CHARS) return { ok: false, error: "This is too long. Shorten it and try again." };
  const sections: LegalSection[] = [];
  let current: LegalSection | null = null;

  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    const where = `Line ${index + 1}`;
    if (line.length > MAX_LINE) return { ok: false, error: `${where} is too long. Split it into two lines.` };

    if (/^##(\s|$)/.test(line)) {
      const title = line.slice(2).trim();
      if (!title) return { ok: false, error: `${where}: the heading is empty.` };
      if (title.length > MAX_TITLE) return { ok: false, error: `${where}: keep each heading under ${MAX_TITLE} characters.` };
      current = { title };
      sections.push(current);
      continue;
    }
    if (!current) return { ok: false, error: `${where}: start with a heading line, like “## Who this policy covers”.` };
    if (/^[-*•]\s+/.test(line)) {
      const point = line.replace(/^[-*•]\s+/, "").trim();
      (current.points ??= []).push(point);
    } else {
      (current.paragraphs ??= []).push(line);
    }
  }

  if (!sections.length) return { ok: false, error: "Add at least one section, starting with a line like “## Heading”." };
  if (sections.length > MAX_SECTIONS) return { ok: false, error: `Use ${MAX_SECTIONS} sections or fewer.` };

  const seen = new Set<string>();
  for (const section of sections) {
    if (!section.paragraphs?.length && !section.points?.length) {
      return { ok: false, error: `The section “${section.title}” has no text under it.` };
    }
    const key = section.title.toLowerCase();
    if (seen.has(key)) return { ok: false, error: `Two sections are called “${section.title}”. Give each its own heading.` };
    seen.add(key);
  }
  return { ok: true, sections };
}
