import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";
import { markOffDays } from "@/lib/calendar-ops";

export const dynamic = "force-dynamic";

const body = z.object({ from: z.string(), to: z.string().optional(), note: z.string().trim().max(200).default("") });

/** Mark one day, or a run of days, as off. Existing bookings are never cancelled: they are reported. */
export const POST = appRoute<Record<string, never>, typeof body>({ body }, async ({ body }) => {
  const outcome = await markOffDays(body.from, body.to, body.note);
  return outcome.ok ? appJson(outcome) : appError(409, outcome.message);
});
