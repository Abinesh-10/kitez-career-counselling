import { appError, appJson, appRoute } from "@/lib/app-api";
import { reopenOffDay } from "@/lib/calendar-ops";

export const dynamic = "force-dynamic";

/** Reopen an off day so it can be booked again. */
export const DELETE = appRoute<{ day: string }>({}, async ({ params }) => {
  const outcome = await reopenOffDay(params.day);
  return outcome.ok ? appJson(outcome) : appError(409, outcome.message);
});
