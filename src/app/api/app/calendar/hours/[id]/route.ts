import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";
import { reopenHours } from "@/lib/calendar-ops";

export const dynamic = "force-dynamic";

/** Reopen hours that were marked unavailable. */
export const DELETE = appRoute<{ id: string }>({}, async ({ params }) => {
  const id = z.uuid().safeParse(params.id);
  if (!id.success) return appError(400, "The request was not valid.");
  const outcome = await reopenHours(id.data);
  return outcome.ok ? appJson(outcome) : appError(409, outcome.message);
});
