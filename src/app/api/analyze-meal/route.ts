import { analysisPrompt, normalizeAnalysis, RawAnalysis } from "@/lib/analysis";
import { aiJson, activeProvider } from "@/lib/server/ai";
import { checkQuota, requireUser } from "@/lib/server/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BASE64 = 6_000_000; // ≈ 4.5 MB image; the app resizes to ~1024 px first

export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  if (!activeProvider()) {
    return Response.json({ error: "AI food recognition is not set up yet. Add GEMINI_API_KEY or ANTHROPIC_API_KEY on the server. You can still add food manually." }, { status: 503 });
  }
  let body: { image?: string; mime?: string; hint?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  let data = String(body.image ?? "");
  let mime = String(body.mime ?? "image/jpeg");
  const m = data.match(/^data:(image\/[a-z+]+);base64,(.*)$/);
  if (m) { mime = m[1]; data = m[2]; }
  if (!data || data.length > MAX_BASE64) return Response.json({ error: "Please choose a smaller photo." }, { status: 413 });
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(mime)) return Response.json({ error: "Unsupported image type" }, { status: 415 });

  const limited = await checkQuota(auth.db, auth.userId, "analyze");
  if (limited) return limited;
  try {
    const raw = (await aiJson(analysisPrompt(body.hint), { data, mime })) as RawAnalysis;
    return Response.json({ ...normalizeAnalysis(raw), provider: activeProvider() });
  } catch (e) {
    console.error("analyze-meal", e);
    return Response.json({ error: "Couldn't analyse this photo right now. Try again, or add the food manually." }, { status: 502 });
  }
}
