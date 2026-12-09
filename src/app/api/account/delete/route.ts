import { adminClient, requireUser } from "@/lib/server/auth";
export const runtime = "nodejs";

/** Permanently deletes the signed-in user. All their rows cascade-delete in Postgres. */
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const admin = adminClient();
  if (!admin) return Response.json({ error: "Account deletion needs SUPABASE_SERVICE_ROLE_KEY on the server." }, { status: 500 });
  const { error } = await admin.auth.admin.deleteUser(auth.userId);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
