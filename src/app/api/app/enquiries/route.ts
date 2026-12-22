import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

const SIZE = 20;
const STATUSES = ["new", "contacted", "closed"];

/** Enquiries, newest first. ?status=new|contacted|closed and ?page=1.. */
export const GET = appRoute({}, async ({ db, request }) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "";
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);

  let query = db.from("enquiries")
    .select("id, reference, parent_name, student_name, education_level, stream, guidance_area, phone, contact_method, status, admin_note, created_at", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (STATUSES.includes(status)) query = query.eq("status", status);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return appJson({
    page,
    pageSize: SIZE,
    total: count ?? 0,
    enquiries: (data ?? []).map((e) => ({
      id: e.id,
      reference: e.reference,
      parentName: e.parent_name,
      studentName: e.student_name,
      level: e.education_level,
      stream: e.stream,
      area: e.guidance_area,
      phone: e.phone,
      contactMethod: e.contact_method,
      status: e.status,
      note: e.admin_note,
      createdAt: e.created_at,
    })),
  });
});
