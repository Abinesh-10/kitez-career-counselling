import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";
import { cancelSession, freeTimesFor, moveBooking } from "@/lib/session-ops";

export const dynamic = "force-dynamic";

const id = z.uuid();

/** Free times this paid session could move to (same service, open, not full, not on an off day). */
export const GET = appRoute<{ id: string }>({}, async ({ params }) => {
  const parsedId = id.safeParse(params.id);
  if (!parsedId.success) return appError(400, "The request was not valid.");
  const times = await freeTimesFor(parsedId.data);
  if (!times) return appError(409, "This session can’t be moved or cancelled any more.");
  return appJson({ times });
});

const decision = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("move"), slotId: z.uuid() }),
  z.object({ intent: z.literal("cancel") }),
]);

/** Move a paid session to another free time, or cancel it (the payment then waits under Refund due). */
export const POST = appRoute<{ id: string }, typeof decision>({ body: decision }, async ({ body, params }) => {
  const parsedId = id.safeParse(params.id);
  if (!parsedId.success) return appError(400, "The request was not valid.");
  const outcome = body.intent === "move" ? await moveBooking(parsedId.data, body.slotId) : await cancelSession(parsedId.data);
  return outcome.ok ? appJson({ ok: true, message: outcome.message }) : appError(409, outcome.message);
});
