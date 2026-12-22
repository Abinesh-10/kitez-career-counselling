import { appJson, appRoute } from "@/lib/app-api";
import { getClosures, getLookAfter } from "@/lib/data/availability";
import { istDay } from "@/lib/calendar-core";

export const dynamic = "force-dynamic";

/**
 * When Ma'am is not available (coming off days, unavailable hours, weekly breaks), and the students
 * who have a booked session at one of those times and need looking after.
 */
export const GET = appRoute({}, async ({ db }) => {
  const closures = await getClosures(db);
  const lookAfter = await getLookAfter(db, closures.closed);
  return appJson({
    today: istDay(new Date()),
    offDays: closures.offDays.slice(0, 120).map((d) => ({ day: d.day, note: d.note })),
    hours: closures.hours.slice(0, 60).map((p) => ({ id: p.id, startsAt: p.starts_at, endsAt: p.ends_at, note: p.note })),
    weekly: closures.rules.map((r) => ({ weekday: r.weekday, from: r.from, to: r.to, note: r.note })),
    lookAfter: lookAfter.map((b) => ({
      id: b.id, startsAt: b.slot.starts_at, service: b.slot.service.title,
      student: { name: b.student.full_name || b.student.email, phone: b.student.phone, email: b.student.email },
    })),
  });
});
