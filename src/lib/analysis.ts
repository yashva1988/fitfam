import { FOOD_BY_ID, FOODS, matchFood } from "./foods";
import type { MealItem } from "./types";

/** Raw shape we ask the vision model to return. */
export interface RawAnalysis {
  is_food?: boolean;
  items?: {
    food_id?: string | null; name?: string; servings?: number; portion_desc?: string; grams?: number;
    confidence?: number; kcal?: number; protein?: number; carbs?: number; fat?: number; fibre?: number;
  }[];
  notes?: string;
}

export interface AnalysisResult {
  is_food: boolean;
  items: (MealItem & { detected_as: string; portion_desc?: string; kcal_low: number; kcal_high: number })[];
  totals: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
  kcal_low: number;
  kcal_high: number;
  confidence: "high" | "medium" | "low";
  notes: string;
}

export function foodListForPrompt() {
  return FOODS.filter((f) => f.cat !== "raw" && f.cat !== "extra")
    .map((f) => `${f.id} | ${f.name} | 1 unit = ${f.unit} ≈ ${f.grams} g | ${f.kcal} kcal`)
    .join("\n");
}

export function analysisPrompt(hint?: string) {
  return `You are a nutrition assistant for a South Indian (Tamil Nadu) family. Identify every distinct food or drink in the photo and estimate portions.

Rules:
- Use the food database below. When an item matches, set "food_id" and give "servings" as a multiple of that food's unit (e.g. 3 idlis -> servings 3; 1.5 cups rice -> servings 1.5).
- If nothing in the database fits, set "food_id": null and estimate kcal, protein, carbs, fat, fibre yourself for the whole portion.
- Estimate grams for the whole visible portion. Use plate (~25 cm), katori (~150 ml) and hand sizes as scale references.
- Separate sambar, chutneys, poriyal, curd, etc. into their own items.
- "confidence" is 0–1: how sure you are about BOTH the identity and the portion.
- If the photo has no food, return {"is_food": false, "items": [], "notes": "..."}.
${hint ? `- User note about this meal: "${hint.slice(0, 200)}"\n` : ""}
Return ONLY JSON:
{"is_food": true, "items": [{"food_id": "idli", "name": "Idli", "servings": 3, "portion_desc": "3 medium idlis", "grams": 120, "confidence": 0.85, "kcal": 174, "protein": 6, "carbs": 36, "fat": 0.6, "fibre": 1.8}], "notes": "short helpful note"}

FOOD DATABASE (id | name | unit | kcal per unit):
${foodListForPrompt()}`;
}

const clamp = (n: unknown, lo: number, hi: number, d: number) => {
  const x = Number(n);
  return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
};
const r1 = (n: number) => Math.round(n * 10) / 10;
const r10 = (n: number) => Math.round(n / 10) * 10;

/** Make model output safe: map to database foods, recompute nutrition, add honest ranges. */
export function normalizeAnalysis(raw: RawAnalysis): AnalysisResult {
  const items: AnalysisResult["items"] = [];
  for (const it of (raw.items ?? []).slice(0, 15)) {
    const label = String(it.name ?? it.food_id ?? "Food").slice(0, 80);
    const conf = clamp(it.confidence, 0.05, 1, 0.6);
    let food = it.food_id ? FOOD_BY_ID[it.food_id] : undefined;
    if (!food && label) {
      const m = matchFood(label);
      // only trust fuzzy matches the model didn't pick if names clearly overlap
      if (m && label.toLowerCase().includes(m.name.toLowerCase().split(" (")[0].split(" ")[0])) food = m;
    }
    let line: MealItem;
    if (food) {
      const servings = clamp(it.servings, food.step, 30, 1);
      const qty = Math.max(food.step, Math.round(servings / food.step) * food.step);
      line = {
        name: food.name, food_id: food.id, qty, unit: food.unit, grams: Math.round(food.grams * qty),
        kcal: Math.round(food.kcal * qty), protein: r1(food.p * qty), carbs: r1(food.c * qty), fat: r1(food.f * qty), fibre: r1(food.fib * qty),
        confidence: conf,
      };
    } else {
      line = {
        name: label, food_id: null, qty: 1, unit: String(it.portion_desc ?? "portion").slice(0, 60), grams: clamp(it.grams, 0, 3000, 0) || null,
        kcal: Math.round(clamp(it.kcal, 0, 2500, 0)), protein: r1(clamp(it.protein, 0, 200, 0)), carbs: r1(clamp(it.carbs, 0, 400, 0)),
        fat: r1(clamp(it.fat, 0, 200, 0)), fibre: r1(clamp(it.fibre, 0, 60, 0)), confidence: conf,
      };
    }
    // uncertainty grows as confidence falls: ±15% at best, up to ±50%
    const u = 0.15 + (1 - conf) * 0.35;
    items.push({ ...line, detected_as: label, portion_desc: it.portion_desc, kcal_low: Math.round(line.kcal * (1 - u)), kcal_high: Math.round(line.kcal * (1 + u)) });
  }
  const sum = (k: "kcal" | "protein" | "carbs" | "fat" | "fibre") => r1(items.reduce((a, i) => a + i[k], 0));
  const totals = { kcal: Math.round(sum("kcal")), protein: sum("protein"), carbs: sum("carbs"), fat: sum("fat"), fibre: sum("fibre") };
  const wConf = totals.kcal ? items.reduce((a, i) => a + (i.confidence ?? 0.6) * i.kcal, 0) / totals.kcal : 0;
  return {
    is_food: raw.is_food !== false && items.length > 0,
    items,
    totals,
    kcal_low: r10(items.reduce((a, i) => a + i.kcal_low, 0)),
    kcal_high: r10(items.reduce((a, i) => a + i.kcal_high, 0)),
    confidence: wConf >= 0.75 ? "high" : wConf >= 0.5 ? "medium" : "low",
    notes: String(raw.notes ?? "").slice(0, 400),
  };
}

/** Pull the first JSON object out of a model reply (handles ```json fences). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI reply was not JSON");
  return JSON.parse(body.slice(start, end + 1));
}
