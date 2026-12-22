import "server-only";
import { cache } from "react";
import { counsellor as builtInCounsellor } from "@/content/site";
import { DEFAULT_POLICIES } from "@/content/policies";
import { brand } from "@/lib/brand";
import { isAdminDbConfigured } from "@/lib/env.server";
import { parsePolicyText, sectionsToText, type LegalSection, type PolicySlug } from "@/lib/policies";
import { SITE_MEDIA_BUCKET } from "@/lib/site-media";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * What the counsellor edits herself. Every reader falls back to the wording built into the
 * site when nothing has been saved yet, or when the database can't be reached, so a page
 * never breaks because of this.
 */

export type CounsellorProfile = {
  name: string;
  role: string;
  /** comma-separated, as she typed it */
  qualifications: string;
  qualificationList: string[];
  introduction: string;
  philosophy: string;
  linkedinUrl: string;
  /** the photo to show: her upload, or the one built into the site */
  photoUrl: string;
  /** her uploaded photo's name in storage, or null while the built-in one is used */
  photoPath: string | null;
};

const listOf = (text: string) => text.split(",").map((part) => part.trim()).filter(Boolean);

const BUILT_IN_PROFILE: CounsellorProfile = {
  name: builtInCounsellor.name,
  role: builtInCounsellor.role,
  qualifications: builtInCounsellor.qualifications.join(", "),
  qualificationList: builtInCounsellor.qualifications,
  introduction: builtInCounsellor.introduction,
  philosophy: builtInCounsellor.philosophy,
  linkedinUrl: builtInCounsellor.linkedinUrl,
  photoUrl: builtInCounsellor.photo,
  photoPath: null,
};

export const getCounsellor = cache(async (): Promise<CounsellorProfile> => {
  if (!isAdminDbConfigured()) return BUILT_IN_PROFILE;
  try {
    const db = createAdminClient();
    const { data } = await db.from("site_profile")
      .select("counsellor_name, role, qualifications, introduction, philosophy, linkedin_url, photo_path").maybeSingle();
    if (!data) return BUILT_IN_PROFILE;
    const photoPath = (data.photo_path as string | null) || null;
    return {
      name: data.counsellor_name,
      role: data.role,
      qualifications: data.qualifications,
      qualificationList: listOf(data.qualifications),
      introduction: data.introduction,
      philosophy: data.philosophy,
      linkedinUrl: data.linkedin_url,
      photoUrl: photoPath ? db.storage.from(SITE_MEDIA_BUCKET).getPublicUrl(photoPath).data.publicUrl : builtInCounsellor.photo,
      photoPath,
    };
  } catch {
    return BUILT_IN_PROFILE;
  }
});

export type Contact = { email: string; phone: string; whatsapp: string; address: string; hours: string; instagramUrl: string };

const BUILT_IN_CONTACT: Contact = {
  email: brand.contact.email,
  phone: brand.contact.phone,
  whatsapp: brand.contact.whatsapp,
  address: brand.contact.address,
  hours: brand.contact.hours,
  instagramUrl: brand.contact.instagramUrl,
};

export const getContact = cache(async (): Promise<Contact> => {
  if (!isAdminDbConfigured()) return BUILT_IN_CONTACT;
  try {
    const { data } = await createAdminClient().from("site_contact")
      .select("email, phone, whatsapp, address, hours, instagram_url").maybeSingle();
    if (!data) return BUILT_IN_CONTACT;
    return {
      email: data.email, phone: data.phone, whatsapp: data.whatsapp,
      address: data.address, hours: data.hours, instagramUrl: data.instagram_url,
    };
  } catch {
    return BUILT_IN_CONTACT;
  }
});

export type Testimonial = { id: string; quote: string; attribution: string; relation: "Parent" | "Student"; isPublished: boolean };

/**
 * Feedback the counsellor has added, newest first. Never throws: if the table isn't there yet or
 * can't be reached, the pages simply show no feedback section.
 */
export async function getTestimonials({ limit, includeHidden = false }: { limit?: number; includeHidden?: boolean } = {}): Promise<Testimonial[]> {
  if (!isAdminDbConfigured()) return [];
  try {
    let query = createAdminClient().from("site_testimonials")
      .select("id, quote, attribution, relation, is_published").order("created_at", { ascending: false });
    if (!includeHidden) query = query.eq("is_published", true);
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id, quote: row.quote, attribution: row.attribution,
      relation: row.relation as "Parent" | "Student", isPublished: row.is_published,
    }));
  } catch {
    return [];
  }
}

export type Policy = { title: string; summary: string; sections: LegalSection[]; draft: boolean };

/** What an admin sees when editing: the saved text, or the built-in wording as text. */
export type PolicyDraft = { title: string; summary: string; body: string; draft: boolean; edited: boolean };

type PolicyRow = { summary: string; body: string; is_draft: boolean };

async function savedPolicy(slug: PolicySlug): Promise<PolicyRow | null> {
  if (!isAdminDbConfigured()) return null;
  try {
    const { data } = await createAdminClient().from("policy_pages").select("summary, body, is_draft").eq("slug", slug).maybeSingle();
    return data;
  } catch {
    return null;
  }
}

export const getPolicy = cache(async (slug: PolicySlug): Promise<Policy> => {
  const builtIn = DEFAULT_POLICIES[slug];
  const row = await savedPolicy(slug);
  if (!row) return { ...builtIn, draft: true };
  const parsed = parsePolicyText(row.body);
  // a saved text that no longer reads (it was checked when saved) must not blank the page
  if (!parsed.ok) return { ...builtIn, draft: true };
  return { title: builtIn.title, summary: row.summary, sections: parsed.sections, draft: row.is_draft };
});

export async function getPolicyDraft(slug: PolicySlug): Promise<PolicyDraft> {
  const builtIn = DEFAULT_POLICIES[slug];
  const row = await savedPolicy(slug);
  if (!row) return { title: builtIn.title, summary: builtIn.summary, body: sectionsToText(builtIn.sections), draft: true, edited: false };
  return { title: builtIn.title, summary: row.summary, body: row.body, draft: row.is_draft, edited: true };
}
