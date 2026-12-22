import type { Metadata } from "next";
import { saveContact, saveProfile } from "@/app/actions/admin-site";
import { addTestimonial, deleteTestimonial, setTestimonialVisible } from "@/app/actions/admin-testimonials";
import { AdminPage } from "@/components/admin-ui";
import { ActionForm, Checkbox, Field, SubmitButton } from "@/components/form";
import { PhotoPicker } from "@/components/photo-picker";
import { counsellor as builtInCounsellor } from "@/content/site";
import { getContact, getCounsellor, getTestimonials } from "@/lib/data/site-content";

export const metadata: Metadata = { title: "Profile and contact" };

export default async function ProfileAndContact() {
  const [profile, contact, feedback] = await Promise.all([getCounsellor(), getContact(), getTestimonials({ includeHidden: true })]);
  return (
    <AdminPage
      title="Profile and contact"
      intro="What students and parents see about you, and how they can reach you. Changes appear on the website as soon as you save."
    >
      <div className="max-w-2xl">
        <h2 className="mb-1 text-xl font-bold">Your profile</h2>
        <p className="mb-5 text-sm leading-6 text-muted">Shown on the home page and wherever the site introduces you.</p>
        <ActionForm action={saveProfile}>
          <PhotoPicker
            name="photo" removeName="removePhoto" currentUrl={profile.photoUrl}
            originalUrl={builtInCounsellor.photo} hasCustomPhoto={Boolean(profile.photoPath)}
          />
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

        <h2 className="mb-1 mt-14 text-xl font-bold">Feedback from families</h2>
        <p className="mb-5 text-sm leading-6 text-muted">
          Kind words from parents and students, shown on the home and counselling pages. Nothing is shown until you add some.
          Add only real feedback that you have written permission to publish. For a student under 18, the permission must come from a parent or guardian.
        </p>
        {feedback.length > 0 && (
          <ul className="mb-8 space-y-3">
            {feedback.map((item) => (
              <li key={item.id} className="panel p-4">
                <p className="whitespace-pre-wrap break-words text-sm leading-6">“{item.quote}”</p>
                <p className="mt-1 text-sm text-muted">{item.attribution} · {item.relation}{!item.isPublished && " · hidden from the website"}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <ActionForm action={setTestimonialVisible} className="contents">
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="visible" value={item.isPublished ? "false" : "true"} />
                    <SubmitButton className="btn btn-outline btn-sm">{item.isPublished ? "Hide from website" : "Show on website"}</SubmitButton>
                  </ActionForm>
                  <ActionForm action={deleteTestimonial} confirm="Delete this feedback permanently?" className="contents">
                    <input type="hidden" name="id" value={item.id} />
                    <SubmitButton className="btn btn-danger btn-sm">Delete</SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addTestimonial}>
          <Field name="quote" label="What they said" as="textarea" rows={4} maxLength={600} hint="Their own words. You may shorten it, but don’t change the meaning." required />
          <Field name="attribution" label="Who it is from" maxLength={80} placeholder="Parent of a Class 12 student, Erode" autoComplete="off"
            hint="Only as they agreed to be named. A first name and the class is enough. No surnames or schools unless they asked." required />
          <Field name="relation" label="They are a" as="select" defaultValue="Parent" required>
            <option value="Parent">Parent</option>
            <option value="Student">Student</option>
          </Field>
          <Checkbox name="permission" label="I have written permission to publish this (from a parent or guardian, if the student is under 18)." />
          <SubmitButton pendingLabel="Adding…">Add feedback</SubmitButton>
        </ActionForm>
      </div>
    </AdminPage>
  );
}
