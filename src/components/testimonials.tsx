import { getTestimonials } from "@/lib/data/site-content";

/**
 * Feedback the counsellor has added herself, each with written permission on file.
 * It draws nothing at all until she has added some, so it never shows placeholders.
 */
export async function Testimonials({ limit = 6, heading = "What families say" }: { limit?: number; heading?: string }) {
  const items = await getTestimonials({ limit });
  if (!items.length) return null;
  return (
    <section aria-labelledby="feedback-heading" className="border-t border-line bg-sand">
      <div className="container-page py-14 sm:py-20">
        <h2 id="feedback-heading" className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">{heading}</h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-md bg-surface p-6">
              <blockquote>
                <p className="whitespace-pre-line break-words leading-7 text-ink/90">“{item.quote}”</p>
                <footer className="mt-4 text-sm font-semibold text-brand">{item.attribution}</footer>
              </blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
