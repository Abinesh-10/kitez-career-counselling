import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { isAdminDbConfigured } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Endpoints for the counsellor's phone app. The app has no cookie: it sends the Supabase
 * access token it got when she signed in ("Authorization: Bearer ..."). Every request is
 * checked here, on the server: the token must be valid and the account must be an admin.
 * A token in a header cannot be sent by another website, so no origin check is needed.
 */

export const appError = (status: number, message: string, code?: string) =>
  NextResponse.json({ error: message, code }, { status, headers: { "Cache-Control": "no-store" } });

export const appJson = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export type AppAdmin = { id: string; email: string };

/** The admin behind the request, or null. Students, expired tokens and no token all give null. */
export async function adminFromRequest(request: Request): Promise<AppAdmin | null> {
  if (!isSupabaseConfigured || !isAdminDbConfigured()) return null;
  const match = /^Bearer\s+(\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return null;
  const db = createAdminClient();
  const { data, error } = await db.auth.getUser(match[1]);
  if (error || !data.user) return null;
  const { data: profile } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return profile?.role === "admin" ? { id: data.user.id, email: data.user.email ?? "" } : null;
}

type Context<P> = { params: Promise<P> };

/** Wraps a handler: admin check first, optional JSON body check, and no error ever leaks details. */
export function appRoute<P = Record<string, never>, T extends z.ZodType = z.ZodUndefined>(
  options: { body?: T },
  handler: (input: { admin: AppAdmin; db: ReturnType<typeof createAdminClient>; body: z.output<T>; params: P; request: Request }) => Promise<Response>,
) {
  return async (request: Request, context: Context<P>) => {
    try {
      const admin = await adminFromRequest(request);
      if (!admin) return appError(401, "Please sign in again.", "signed_out");
      let body: z.output<T> = undefined as z.output<T>;
      if (options.body) {
        const parsed = options.body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return appError(400, "The request was not valid.");
        body = parsed.data as z.output<T>;
      }
      const params = (await context?.params) as P;
      return await handler({ admin, db: createAdminClient(), body, params, request });
    } catch (error) {
      console.error("App API failed", error instanceof Error ? error.message : error);
      return appError(500, "Something went wrong on our side. Please try again.");
    }
  };
}
