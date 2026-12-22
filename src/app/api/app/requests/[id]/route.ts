import { z } from "zod";
import { appError, appJson, appRoute } from "@/lib/app-api";
import { approveRequest, declineRequest } from "@/lib/review";

export const dynamic = "force-dynamic";

const id = z.uuid();
const decision = z.object({ intent: z.enum(["approve", "decline"]), reply: z.string().trim().max(500).default("") });

/** Approve (holds the time for the student for 48 hours) or decline a time request. Same rules as the admin site. */
export const POST = appRoute<{ id: string }, typeof decision>({ body: decision }, async ({ body, params }) => {
  const parsedId = id.safeParse(params.id);
  if (!parsedId.success) return appError(400, "The request was not valid.");
  const outcome = body.intent === "approve" ? await approveRequest(parsedId.data, body.reply) : await declineRequest(parsedId.data, body.reply);
  return outcome.ok ? appJson(outcome) : appError(409, outcome.message);
});
