import { addDays, dayStart, isMonth, istDay, shiftMonth } from "@/lib/calendar-core";
import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  slot_id: string;
  student: { full_name: string; email: string; phone: string } | null;
  slot: { starts_at: string; ends_at: string; service_id: string; service: { title: string } };
};

/**
 * Paid, confirmed sessions from the start of today (Indian time) for the next 60 days, earliest
 * first. `details` is what the student sees: their own joining details, else the time's, else
 * the service's common details.
 */
export const GET = appRoute({}, async ({ db, request }) => {
  // ?month=2026-12 gives that whole calendar month instead (for the calendar screen)
  const month = new URL(request.url).searchParams.get("month");
  const from = month && isMonth(month) ? dayStart(`${month}-01`).toISOString() : dayStart(istDay(new Date())).toISOString();
  const to = month && isMonth(month) ? dayStart(`${shiftMonth(month, 1)}-01`).toISOString() : dayStart(addDays(istDay(new Date()), 60)).toISOString();

  const { data, error } = await db.from("counselling_bookings")
    .select("id, slot_id, student:profiles(full_name, email, phone), slot:counselling_slots!inner(starts_at, ends_at, service_id, service:counselling_services(title))")
    .eq("status", "confirmed").gte("slot.starts_at", from).lt("slot.starts_at", to)
    .limit(500);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Row[];

  const ids = rows.map((r) => r.id);
  const slotIds = [...new Set(rows.map((r) => r.slot_id))];
  const [own, timed, common] = await Promise.all([
    ids.length ? db.from("counselling_booking_details").select("booking_id, meeting_details").in("booking_id", ids) : { data: [], error: null },
    slotIds.length ? db.from("counselling_slots").select("id, meeting_details").in("id", slotIds) : { data: [], error: null },
    db.from("counselling_service_details").select("service_id, meeting_details"),
  ]);
  for (const r of [own, timed, common]) if (r.error) throw new Error(r.error.message);
  const byOwn = new Map((own.data ?? []).map((r) => [r.booking_id as string, r.meeting_details as string]));
  const bySlot = new Map((timed.data ?? []).map((r) => [r.id as string, r.meeting_details as string]));
  const byService = new Map((common.data ?? []).map((r) => [r.service_id as string, r.meeting_details as string]));

  return appJson({
    bookings: rows
      .sort((a, b) => a.slot.starts_at.localeCompare(b.slot.starts_at))
      .map((r) => ({
        id: r.id,
        startsAt: r.slot.starts_at,
        endsAt: r.slot.ends_at,
        service: r.slot.service.title,
        student: r.student?.full_name ?? "",
        email: r.student?.email ?? "",
        phone: r.student?.phone ?? "",
        details: [byOwn.get(r.id), bySlot.get(r.slot_id), byService.get(r.slot.service_id)].find((d) => d && d.trim())?.trim() ?? "",
      })),
  });
});
