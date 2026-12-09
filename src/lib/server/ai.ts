import "server-only";
import { extractJson } from "../analysis";

/**
 * Server-side AI gateway. Keys never reach the browser.
 * Providers: Google Gemini (free tier available) or Anthropic Claude.
 */
export type Provider = "gemini" | "anthropic";

export function activeProvider(): Provider | null {
  const want = (process.env.AI_PROVIDER ?? "").toLowerCase();
  if (want === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (want === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

interface Img { data: string; mime: string }

async function gemini(prompt: string, image?: Img): Promise<string> {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const parts: unknown[] = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2, responseMimeType: "application/json" } }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return j.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

async function anthropic(prompt: string, image?: Img): Promise<string> {
  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
  const content: unknown[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: image.mime, data: image.data } });
  content.push({ type: "text", text: prompt });
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 2000, temperature: 0.2, messages: [{ role: "user", content }] }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`Claude error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
}

export async function aiJson(prompt: string, image?: Img): Promise<unknown> {
  const p = activeProvider();
  if (!p) throw new Error("AI_NOT_CONFIGURED");
  const text = p === "gemini" ? await gemini(prompt, image) : await anthropic(prompt, image);
  return extractJson(text);
}
