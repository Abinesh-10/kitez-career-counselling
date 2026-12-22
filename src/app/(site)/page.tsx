import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CounsellorPhoto, CounsellorSection } from "@/components/counsellor";
import { FlightStory } from "@/components/flight-story";
import { JsonLd } from "@/components/json-ld";
import { Testimonials } from "@/components/testimonials";
import { brand } from "@/lib/brand";
import { getContact, getCounsellor } from "@/lib/data/site-content";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: { absolute: "Career Counselling in Erode, Tamil Nadu · Kitez" },
  description:
    "Online career counselling for Class 8–12 students across Tamil Nadu, from Erode. One-to-one sessions, aptitude assessment and course guidance with Premalatha.",
  alternates: { canonical: "/" },
};

/** Who Kitez helps, in the words a student or parent would search with. */
const WHO = [
  ["Class 8 to 10", "Understand your strengths and interests early, and what choosing a group or stream after Class 10 really involves."],
  ["Class 11 and 12", "Explore courses, colleges and entrance examinations, and plan admissions together with your family."],
  ["Design careers", "Choose a design field, prepare a portfolio and understand the entrance tests."],
  ["Aptitude assessment", "A career aptitude and psychometric assessment, to start a better-informed conversation."],
];

const JOURNEY = [
  { title: "Discover", focus: "Start with the student", detail: "Strengths, interests, and what matters to them and their family." },
  { title: "Explore", focus: "Look past the familiar options", detail: "The courses and careers that could fit, including ones you haven’t heard of." },
  { title: "Choose", focus: "Decide with a clearer picture", detail: "Settle the next step, with a plan for getting there." },
];

const WORK = [
  ["Counselling and Admission Guidance", "Conversations with students and parents about strengths, interests, courses, colleges and how admission works.", "/counselling"],
  ["Career and Education Information", "A growing, plainly written view of the options, including less familiar ones.", "/explore-careers"],
  ["Career-Exploration Videos", "Programmes students can watch at their own pace before deciding what to look into further.", "/explore-careers"],
  ["Student Workbooks", "Free worksheets and checklists to think things through at home.", "/resources"],
];

export default async function HomePage() {
  const [{ email, phone, address, instagramUrl }, counsellor] = await Promise.all([getContact(), getCounsellor()]);
  const site = publicEnv.siteUrl;
  // only details Premalatha has confirmed: the town and state, plus whatever she has saved in Profile and contact
  const business = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${site}/#business`,
    name: brand.fullName,
    url: site,
    image: `${site}/opengraph-image`,
    description:
      "Online career counselling, aptitude assessment and admission guidance for Class 8–12 students and parents across Tamil Nadu.",
    founder: { "@type": "Person", name: counsellor.name, jobTitle: counsellor.role },
    address: {
      "@type": "PostalAddress",
      ...(address ? { streetAddress: address } : {}),
      addressLocality: "Erode",
      addressRegion: "Tamil Nadu",
      addressCountry: "IN",
    },
    areaServed: { "@type": "State", name: "Tamil Nadu" },
    ...(phone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    ...(instagramUrl ? { sameAs: [instagramUrl] } : {}),
    makesOffer: ["Career counselling", "Group career counselling", "Career aptitude assessment", "Admission guidance"].map((name) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name },
    })),
  };

  return (
    <>
      <JsonLd data={business} />
      <section className="overflow-hidden bg-sand">
        <div className="container-page grid items-center gap-20 py-14 sm:py-20 lg:grid-cols-[1.45fr_1fr]">
          <div>
            <h1 className="rise text-[2.6rem] font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
              Helping Students Make Informed Career Choices
            </h1>
            <p className="rise mt-7 max-w-xl text-xl leading-9 text-ink/85" style={{ "--d": "0.18s" } as React.CSSProperties}>{brand.supportingLine}</p>
            <div className="rise mt-9 flex flex-col gap-3 sm:flex-row" style={{ "--d": "0.34s" } as React.CSSProperties}>
              <Link href="/counselling" className="btn btn-primary px-7">Book counselling</Link>
              <Link href="/contact#enquiry" className="btn border-2 border-brand px-7 text-brand hover:bg-surface">Send an enquiry</Link>
            </div>
            {/* who is behind it, in the first screen: her name and qualifications as she saved them */}
            <p className="rise mt-6 max-w-xl text-sm leading-6 text-ink/75" style={{ "--d": "0.5s" } as React.CSSProperties}>
              <span className="font-semibold text-brand">{counsellor.name}</span>
              {counsellor.qualificationList.length > 0 && `, ${counsellor.qualificationList.join(", ")}`}
              {" · "}Online across Tamil Nadu · Erode
            </p>
          </div>
          <div className="hero-photo"><CounsellorPhoto priority /></div>
        </div>
      </section>

      <section aria-labelledby="journey-heading" className="container-page py-20 sm:py-28">
        <h2 id="journey-heading" className="mb-8 text-4xl font-extrabold">{brand.tagline}</h2>
        <FlightStory stages={JOURNEY} />
      </section>

      <CounsellorSection enquiryHref="/contact#enquiry" showPhoto={false} />

      <Testimonials limit={6} />

      <section aria-labelledby="who-heading" className="container-page py-16 sm:py-24">
        <h2 id="who-heading" className="max-w-3xl text-3xl font-extrabold">Career counselling for students across Tamil Nadu</h2>
        <p className="mt-4 max-w-2xl leading-8 text-ink/85">
          Kitez is based in Erode and works online, so students and parents anywhere in Tamil Nadu can book a session from home.
        </p>
        <dl className="mt-10 max-w-4xl border-t-2 border-brand">
          {WHO.map(([term, detail]) => (
            <div key={term} className="grid gap-2 border-b border-brand/20 py-6 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <dt className="font-display text-lg font-extrabold text-brand">{term}</dt>
              <dd className="leading-7 text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="work-heading" className="container-page py-16 sm:py-24">
        <h2 id="work-heading" className="text-3xl font-extrabold">What We Do</h2>
        <ul className="mt-10 border-t-2 border-brand">
          {WORK.map(([title, detail, href]) => (
            <li key={title} className="reveal isolate border-b border-brand/20">
              <Link href={href} className="work-row group relative grid gap-2 py-7 md:grid-cols-[1.2fr_1fr_auto] md:items-center md:gap-10">
                <span className="font-display text-xl font-extrabold leading-snug text-brand group-hover:text-lagoon">{title}</span>
                <span className="leading-7 text-muted">{detail}</span>
                <ArrowRight aria-hidden size={24} className="hidden text-brand transition-transform group-hover:translate-x-1.5 md:block" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
