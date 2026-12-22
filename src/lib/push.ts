import "server-only";
import { buildMessages, deadTokens, type Alert } from "@/lib/push-core";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Push alerts to the counsellor's phone(s) through Expo's push service. Never throws and does
 * nothing until a phone has signed in to the app, so it is safe to call next to any email.
 */

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

export async function pushToAdmins(alert: Alert): Promise<void> {
  try {
    const db = createAdminClient();
    const { data: admins } = await db.from("profiles").select("id").eq("role", "admin");
    if (!admins?.length) return;
    const { data: devices } = await db.from("admin_devices").select("push_token").in("user_id", admins.map((a) => a.id));
    const tokens = (devices ?? []).map((d) => d.push_token);
    if (!tokens.length) return;

    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(buildMessages(tokens, alert)),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error("Push failed:", response.status);
      return;
    }
    const { data: tickets } = (await response.json()) as { data?: unknown };
    const dead = deadTokens(tokens, tickets);
    if (dead.length) await db.from("admin_devices").delete().in("push_token", dead);
  } catch (error) {
    console.error("Push failed:", error instanceof Error ? error.message : error);
  }
}
