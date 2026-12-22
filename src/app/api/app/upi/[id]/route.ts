import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";
import { reviewUpi } from "@/lib/review";

export const dynamic = "force-dynamic";

const id = z.uuid();
const decision = z.object({ intent: z.enum(["approve", "reject"]), reason: z.string().trim().max(500).default("") });

/** Approve or reject one UPI payment. Same rules as the admin site: nothing unlocks until she approves. */
export const POST = appRoute<{ id: string }, typeof decision>({ body: decision }, async ({ admin, body, params }) => {
  const parsedId = id.safeParse(params.id);
  if (!parsedId.success) return appError(400, "The request was not valid.");
  const outcome = await reviewUpi(admin.id, parsedId.data, body.intent === "approve", body.reason);
  return outcome.ok ? appJson(outcome) : appError(409, outcome.message);
});
