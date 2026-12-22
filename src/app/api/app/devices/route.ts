import { z } from "zod";
import { appJson, appRoute } from "@/lib/app-api";

export const dynamic = "force-dynamic";

// an Expo push token looks like ExponentPushToken[xxxxxxxx]
const token = z.string().trim().regex(/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$/, "Not a push token.");

/** The app calls this after sign-in so this phone gets alerts. Safe to repeat. */
export const POST = appRoute({
  body: z.object({
    token,
    platform: z.enum(["android", "ios"]).default("android"),
    deviceName: z.string().trim().max(100).default(""),
  }),
}, async ({ admin, db, body }) => {
  // a phone belongs to whoever signed in on it last
  const { error } = await db.from("admin_devices").upsert(
    { user_id: admin.id, push_token: body.token, platform: body.platform, device_name: body.deviceName, last_seen_at: new Date().toISOString() },
    { onConflict: "push_token" },
  );
  if (error) throw new Error(error.message);
  return appJson({ ok: true });
});

/** The app calls this on sign-out, so a phone that is signed out stops getting alerts. */
export const DELETE = appRoute({ body: z.object({ token }) }, async ({ admin, db, body }) => {
  const { error } = await db.from("admin_devices").delete().eq("push_token", body.token).eq("user_id", admin.id);
  if (error) throw new Error(error.message);
  return appJson({ ok: true });
});
