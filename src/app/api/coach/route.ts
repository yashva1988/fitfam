import { aiJson, activeProvider } from "@/lib/server/ai";
import { checkQuota, requireUser } from "@/lib/server/auth";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Optional AI tip for "What can I eat?". The app works fully without it. */
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  if (!activeProvider()) return Response.json({ error: "AI not configured" }, { status: 503 });
  const ctx = await req.json().catch(() => null);
  if (!ctx) return Response.json({ error: "Bad request" }, { status: 400 });
  const limited = await checkQuota(auth.db, auth.userId, "coach");
  if (limited) return limited;
  const safe = JSON.stringify(ctx).slice(0, 3000);
  const prompt = `You are a kind, practical South Indian nutrition coach. Using ONLY the data below, give one short encouraging tip (max 40 words) and up to 3 extra South Indian meal ideas that fit the remaining calories and protein. Use household portions (idlis, cups, katori). Never suggest skipping meals, fasting, supplements, or anything below the calorie floor. Never shame. If medical conditions are listed, respect them.
DATA: ${safe}
Return ONLY JSON: {"tip": "...", "ideas": [{"title": "...", "portion": "...", "kcal": 0, "protein": 0, "why": "..."}]}`;
  try {
    const out = (await aiJson(prompt)) as { tip?: string; ideas?: { title?: string; portion?: string; kcal?: number; protein?: number; why?: string }[] };
    return Response.json({
      tip: String(out.tip ?? "").slice(0, 300),
      ideas: (out.ideas ?? []).slice(0, 3).map((i) => ({
        title: String(i.title ?? "").slice(0, 80), portion: String(i.portion ?? "").slice(0, 120),
        kcal: Math.max(0, Math.min(1500, Math.round(Number(i.kcal) || 0))), protein: Math.max(0, Math.min(120, Math.round(Number(i.protein) || 0))),
        why: String(i.why ?? "").slice(0, 160),
      })),
    });
  } catch (e) {
    console.error("coach", e);
    return Response.json({ error: "Coach is unavailable right now" }, { status: 502 });
  }
}
