import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

const SIZE = 25;

/** Registered students, newest first, with a search by name or email. */
export const GET = appRoute({}, async ({ db, request }) => {
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(500, Number(url.searchParams.get("page")) || 1));
  // keep only characters that cannot alter PostgREST's filter syntax
  const q = (url.searchParams.get("q") ?? "").replace(/[^\p{L}\p{N}@._+\- ]/gu, "").trim().slice(0, 80);

  let query = db.from("profiles")
    .select("id, full_name, email, phone, created_at, purchases(status, views_allowed, views_used)", { count: "exact" })
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .range((page - 1) * SIZE, page * SIZE - 1);
  if (q) query = query.or(`full_name.ilike."%${q}%",email.ilike."%${q}%"`);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return appJson({
    page, pageSize: SIZE, total: count ?? 0,
    students: (data ?? []).map((s) => {
      const active = ((s.purchases ?? []) as { status: string; views_allowed: number; views_used: number }[]).filter((p) => p.status === "active");
      return {
        id: s.id as string, name: (s.full_name as string) || "", email: s.email as string, phone: (s.phone as string) ?? "", registeredAt: s.created_at as string,
        videos: active.length, viewingsLeft: active.reduce((n, p) => n + p.views_allowed - p.views_used, 0),
      };
    }),
  });
});
