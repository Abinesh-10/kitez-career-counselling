import { describe, expect, it } from "vitest";
import { DEFAULT_POLICIES } from "../src/content/policies";
import { parsePolicyText, POLICY_SLUGS, sectionsToText } from "../src/lib/policies";
import { isSavedKey, SAVED_MESSAGES, savedUrl } from "../src/lib/saved";

describe("policy text", () => {
  it("turns every built-in policy into text and back without changing a word", () => {
    for (const slug of POLICY_SLUGS) {
      const { sections } = DEFAULT_POLICIES[slug];
      const parsed = parsePolicyText(sectionsToText(sections));
      expect(parsed.ok, slug).toBe(true);
      if (parsed.ok) expect(parsed.sections, slug).toEqual(sections.map((s) => ({ title: s.title, ...(s.paragraphs && { paragraphs: s.paragraphs }), ...(s.points && { points: s.points }) })));
    }
  });

  it("reads headings, paragraphs and bullets", () => {
    const result = parsePolicyText("## Videos\nYou watch online.\n- First point\n* Second point\n\n## Charges\nNone.");
    expect(result).toEqual({
      ok: true,
      sections: [
        { title: "Videos", paragraphs: ["You watch online."], points: ["First point", "Second point"] },
        { title: "Charges", paragraphs: ["None."] },
      ],
    });
  });

  it("copes with Windows line endings and stray blank lines", () => {
    const result = parsePolicyText("\r\n\r\n## A\r\n\r\ntext\r\n\r\n");
    expect(result).toEqual({ ok: true, sections: [{ title: "A", paragraphs: ["text"] }] });
  });

  it("explains what is wrong instead of saving something broken", () => {
    const error = (text: string) => { const r = parsePolicyText(text); return r.ok ? "" : r.error; };
    expect(error("")).toMatch(/at least one section/);
    expect(error("Some text with no heading")).toMatch(/Line 1.*heading/);
    expect(error("## Empty\n## Next\ntext")).toMatch(/“Empty” has no text/);
    expect(error("## Same\ntext\n## same\nmore")).toMatch(/Two sections are called/);
    expect(error("## \ntext")).toMatch(/heading is empty/);
    expect(error("## " + "x".repeat(121) + "\ntext")).toMatch(/under 120/);
    expect(error("## A\n" + "y".repeat(2001))).toMatch(/too long/);
  });
});

import { fitWithin } from "../src/lib/image-fit";

describe("photo sizing", () => {
  it("shrinks large photos to a longest side of 2000 and keeps their shape", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1500, height: 2000 });
  });
  it("never enlarges a small photo", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1, 1)).toEqual({ width: 1, height: 1 });
  });
});

describe("after saving", () => {
  it("sends profile and contact saves to Settings, and policy saves to the policy list", () => {
    expect(savedUrl("profile")).toBe("/admin/settings?saved=profile");
    expect(savedUrl("photo")).toBe("/admin/settings?saved=photo");
    expect(savedUrl("contact")).toBe("/admin/settings?saved=contact");
    expect(savedUrl("policy-published", "refund-policy")).toBe("/admin/policies?saved=policy-published&page=refund-policy");
    expect(savedUrl("policy-reset")).toBe("/admin/policies?saved=policy-reset");
  });

  it("only accepts known keys, so the address can't put its own words on the screen", () => {
    for (const key of Object.keys(SAVED_MESSAGES)) expect(isSavedKey(key)).toBe(true);
    for (const bad of ["", "toString", "__proto__", "<b>hi</b>", undefined, 5]) expect(isSavedKey(bad)).toBe(false);
  });
});
