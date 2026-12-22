import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

const id = z.uuid();
const change = z.object({
  status: z.enum(["new", "contacted", "closed"]),
  // left out = keep the existing note
  note: z.string().trim().max(2000).optional(),
});

/** Mark an enquiry new, contacted or closed, and optionally replace its private note. Same rules as the admin site. */
export const PATCH = appRoute<{ id: string }, typeof change>({ body: change }, async ({ db, body, params }) => {
  const parsedId = id.safeParse(params.id);
  if (!parsedId.success) return appError(400, "The request was not valid.");
  const update = body.note === undefined ? { status: body.status } : { status: body.status, admin_note: body.note };
  const { data, error } = await db.from("enquiries").update(update).eq("id", parsedId.data).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) return appError(404, "That enquiry no longer exists.");
  return appJson({ ok: true });
});
