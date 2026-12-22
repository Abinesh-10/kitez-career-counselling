import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

type Row = {
  id: string; status: string; starts_at: string; student_note: string; admin_reply: string; created_at: string;
  student: { full_name: string; email: string; phone: string } | null;
  service: { title: string; duration_minutes: number; price_paise: number };
};
const SELECT = "id, status, starts_at, student_note, admin_reply, created_at, student:profiles(full_name, email, phone), service:counselling_services(title, duration_minutes, price_paise)";

/** Times students ask for that are not listed: the ones waiting for her answer, and the last few she answered. */
export const GET = appRoute({}, async ({ db }) => {
  const [waiting, answered] = await Promise.all([
    db.from("time_requests").select(SELECT).eq("status", "pending").order("starts_at", { ascending: true }),
    db.from("time_requests").select(SELECT).in("status", ["approved", "declined"]).order("decided_at", { ascending: false }).limit(15),
  ]);
  if (waiting.error) throw new Error(waiting.error.message);
  if (answered.error) throw new Error(answered.error.message);
  const shape = (r: Row) => ({
    id: r.id, status: r.status, startsAt: r.starts_at, askedAt: r.created_at, note: r.student_note, reply: r.admin_reply,
    service: r.service.title, minutes: r.service.duration_minutes, pricePaise: r.service.price_paise,
    student: { name: r.student?.full_name || r.student?.email || "A student", email: r.student?.email ?? "", phone: r.student?.phone ?? "" },
  });
  return appJson({ waiting: (waiting.data as unknown as Row[]).map(shape), recent: (answered.data as unknown as Row[]).map(shape) });
});
