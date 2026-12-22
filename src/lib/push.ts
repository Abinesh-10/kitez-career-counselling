import "server-only";
import { serverEnv } from "@/lib/env.server";
import { serviceAccountAssertion } from "@/lib/google-assertion";
import { buildMessage, isDeadToken, type Alert } from "@/lib/push-core";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Alerts to the counsellor's phone(s) through Firebase Cloud Messaging. Never throws, and does
 * nothing until Firebase is set up and a phone has signed in to the app, so it is safe to call
 * next to any email.
 */

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string | null> {
  const { clientEmail, privateKey } = serverEnv.fcm;
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: serviceAccountAssertion(clientEmail, privateKey, Date.now(), SCOPE),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    console.error("Firebase sign-in failed:", response.status);
    return null;
  }
  const { access_token, expires_in } = (await response.json()) as { access_token: string; expires_in: number };
  cached = { token: access_token, expires: Date.now() + expires_in * 1000 };
  return access_token;
}

export const isPushConfigured = () => Boolean(serverEnv.fcm.projectId && serverEnv.fcm.clientEmail && serverEnv.fcm.privateKey);

export async function pushToAdmins(alert: Alert): Promise<void> {
  try {
    if (!isPushConfigured()) return;
    const db = createAdminClient();
    const { data: admins } = await db.from("profiles").select("id").eq("role", "admin");
    if (!admins?.length) return;
    const { data: devices } = await db.from("admin_devices").select("push_token").in("user_id", admins.map((a) => a.id));
    const tokens = (devices ?? []).map((d) => d.push_token);
    if (!tokens.length) return;

    const bearer = await accessToken();
    if (!bearer) return;
    const url = `https://fcm.googleapis.com/v1/projects/${serverEnv.fcm.projectId}/messages:send`;
    const dead: string[] = [];
    await Promise.all(tokens.map(async (token) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
        body: JSON.stringify(buildMessage(token, alert)),
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) return;
      const body = await response.json().catch(() => null);
      if (isDeadToken(response.status, body)) dead.push(token);
      else console.error("Push failed:", response.status);
    }));
    if (dead.length) await db.from("admin_devices").delete().in("push_token", dead);
  } catch (error) {
    console.error("Push failed:", error instanceof Error ? error.message : error);
  }
}
