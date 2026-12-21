import type { Metadata } from "next";
import Image from "next/image";
import { saveContact, saveProfile } from "@/app/actions/admin-site";
import { AdminPage } from "@/components/admin-ui";
import { ActionForm, Checkbox, Field, SubmitButton } from "@/components/form";
import { getContact, getCounsellor } from "@/lib/data/site-content";
import { MAX_PHOTO_BYTES } from "@/lib/site-media";

export const metadata: Metadata = { title: "Profile and contact" };

export default async function ProfileAndContact() {
  const [profile, contact] = await Promise.all([getCounsellor(), getContact()]);
  return (
    <AdminPage
      title="Profile and contact"
      intro="What students and parents see about you, and how they can reach you. Changes appear on the website as soon as you save."
    >
      <div className="max-w-2xl">
        <h2 className="mb-1 text-xl font-bold">Your profile</h2>
        <p className="mb-5 text-sm leading-6 text-muted">Shown on the home page and wherever the site introduces you.</p>
        <ActionForm action={saveProfile}>
          <div className="flex flex-wrap items-center gap-5">
            <div className="relative size-32 shrink-0 overflow-hidden rounded-sm border border-line bg-brand-dark">
              <Image src={profile.photoUrl} alt={`Your current photo`} fill sizes="128px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <Field
                name="photo" label="Change your photo" type="file" accept="image/jpeg,image/png,image/webp" maxBytes={MAX_PHOTO_BYTES}
                hint="A square picture of your face works best. JPEG, PNG or WebP, up to 2.5 MB. Leave this empty to keep the current photo."
              />
              {profile.photoPath && <Checkbox name="removePhoto" label="Go back to the original photo built into the site" />}
            </div>
          </div>
          <Field name="name" label="Your name" defaultValue={profile.name} autoComplete="off" required />
          <Field name="role" label="Your role" defaultValue={profile.role} hint="Shown as “Academic Consultant and Founder of Kitez”." required />
          <Field
            name="qualifications" label="Qualifications" defaultValue={profile.qualifications}
            hint="Separate several with commas, for example: Certified Career Analyst, M.A. Psychology. Leave blank to show none."
          />
          <Field name="introduction" label="About you" as="textarea" rows={5} defaultValue={profile.introduction} required />
          <Field name="philosophy" label="Your own words (a short quote)" as="textarea" rows={3} defaultValue={profile.philosophy} hint="Shown in quotation marks. Leave blank to hide it." />
          <Field name="linkedinUrl" label="LinkedIn link" defaultValue={profile.linkedinUrl} placeholder="https://www.linkedin.com/in/…" hint="Leave blank to hide the link." autoComplete="off" />
          <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
        </ActionForm>

        <h2 className="mb-1 mt-14 text-xl font-bold">Contact details</h2>
        <p className="mb-5 text-sm leading-6 text-muted">
          Shown on the Contact page and in the footer of every page. Anything you leave blank is simply not shown.
          Only add details you are happy for the public to see.
        </p>
        <ActionForm action={saveContact}>
          <Field name="email" label="Email" type="email" defaultValue={contact.email} autoComplete="off" />
          <Field name="phone" label="Phone number" type="tel" defaultValue={contact.phone} autoComplete="off" placeholder="+91 98765 43210" />
          <Field
            name="whatsapp" label="WhatsApp number" defaultValue={contact.whatsapp} autoComplete="off" placeholder="91 98765 43210"
            hint="With the country code. Adds a “Message us on WhatsApp” button to the site."
          />
          <Field name="address" label="Address" as="textarea" rows={3} defaultValue={contact.address} />
          <Field name="hours" label="Working hours" defaultValue={contact.hours} placeholder="Monday to Saturday, 10 am to 6 pm" />
          <Field name="instagramUrl" label="Instagram link" defaultValue={contact.instagramUrl} placeholder="https://www.instagram.com/…" autoComplete="off" />
          <SubmitButton pendingLabel="Saving…">Save contact details</SubmitButton>
        </ActionForm>
      </div>
    </AdminPage>
  );
}
