import { addDays, dayStart, istDay } from "@/lib/calendar-core";
import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

/** The numbers on the app's home screen: what needs Ma'am's attention, and today's sessions. */
export const GET = appRoute({}, async ({ db }) => {
  const today = istDay(new Date());
  const from = dayStart(today).toISOString();
  const tomorrow = dayStart(addDays(today, 1)).toISOString();
  const weekEnd = dayStart(addDays(today, 8)).toISOString();

  const sessions = (start: string, end: string) =>
    db.from("counselling_bookings")
      .select("id, slot:counselling_slots!inner(starts_at)", { count: "exact", head: true })
      .eq("status", "confirmed").gte("slot.starts_at", start).lt("slot.starts_at", end);

  const [enquiries, upi, requests, todays, week] = await Promise.all([
    db.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("upi_claims").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("time_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    sessions(from, tomorrow),
    sessions(tomorrow, weekEnd),
  ]);
  const failed = [enquiries, upi, requests, todays, week].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  return appJson({
    newEnquiries: enquiries.count ?? 0,
    upiToCheck: upi.count ?? 0,
    timeRequests: requests.count ?? 0,
    sessionsToday: todays.count ?? 0,
    sessionsNext7Days: week.count ?? 0,
  });
});
