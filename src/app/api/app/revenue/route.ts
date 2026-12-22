import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

const SIZE = 20;
const STATUSES = ["paid", "pending", "created", "failed", "cancelled", "needs_refund", "refunded"];

/** Money: verified totals, sales by video, and the payment history (a page at a time, newest first). */
export const GET = appRoute({}, async ({ db, request }) => {
  const url = new URL(request.url);
  const status = STATUSES.includes(url.searchParams.get("status") ?? "") ? url.searchParams.get("status")! : "";
  const page = Math.max(1, Math.min(500, Number(url.searchParams.get("page")) || 1));

  let query = db.from("payments")
    .select("id, kind, description, amount_paise, status, created_at, paid_at, failure_reason, student:profiles(full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * SIZE, page * SIZE - 1);
  if (status) query = query.eq("status", status);

  const [overview, sales, list] = await Promise.all([db.rpc("admin_overview"), page === 1 ? db.rpc("admin_video_sales") : Promise.resolve(null), query]);
  if (overview.error) throw new Error(overview.error.message);
  if (list.error) throw new Error(list.error.message);
  const stats = overview.data;
  const rows = list.data as unknown as { id: string; kind: string; description: string; amount_paise: number; status: string; created_at: string; paid_at: string | null; failure_reason: string | null; student: { full_name: string; email: string } | null }[];

  return appJson({
    totals: page === 1 ? { revenue: stats.revenue_paise, videos: stats.video_revenue_paise, counselling: stats.counselling_revenue_paise } : null,
    videoSales: sales && !sales.error ? (sales.data as { title: string; sales: number; revenue_paise: number }[]).map((v) => ({ title: v.title, sales: v.sales, revenuePaise: v.revenue_paise })) : [],
    page, pageSize: SIZE, total: list.count ?? 0,
    payments: rows.map((p) => ({
      id: p.id, kind: p.kind, description: p.description, amountPaise: p.amount_paise, status: p.status,
      at: p.paid_at ?? p.created_at, reason: p.failure_reason ?? "", student: p.student?.full_name || p.student?.email || "",
    })),
  });
});
