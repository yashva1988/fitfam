import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const demoAllowed = () => !URL_ && (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_AI === "true");

/** Verifies the caller's Supabase access token and returns a user-scoped client (RLS applies). */
export async function requireUser(req: Request): Promise<{ userId: string; db: SupabaseClient | null } | Response> {
  if (!URL_ || !ANON) {
    if (demoAllowed()) return { userId: "demo", db: null };
    return Response.json({ error: "Server is not configured" }, { status: 500 });
  }
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Please sign in" }, { status: 401 });
  const db = createClient(URL_, ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Session expired – please sign in again" }, { status: 401 });
  return { userId: data.user.id, db };
}

export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL_ || !key) return null;
  return createClient(URL_, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Per-user daily AI quota, stored in ai_usage (RLS: users can only insert/read their own rows). */
export async function checkQuota(db: SupabaseClient | null, userId: string, kind: string): Promise<Response | null> {
  if (!db) return null;
  const limit = Number(process.env.AI_DAILY_LIMIT ?? 40);
  const since = new Date(Date.now() - 86400000).toISOString();
  const { count } = await db.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= limit) {
    return Response.json({ error: `Daily AI limit reached (${limit}). You can still add food manually.` }, { status: 429 });
  }
  await db.from("ai_usage").insert({ user_id: userId, kind });
  return null;
}
