import { describe, it, expect } from "vitest";
import { normalizeAnalysis, extractJson, analysisPrompt } from "@/lib/analysis";

describe("photo analysis post-processing", () => {
  it("maps to database foods and recomputes nutrition with honest ranges", () => {
    const r = normalizeAnalysis({
      is_food: true,
      items: [
        { food_id: "idli", name: "Idli", servings: 3, confidence: 0.9, kcal: 999 },
        { food_id: "sambar", name: "Sambar", servings: 1, confidence: 0.8 },
        { food_id: "coconut_chutney", name: "Coconut chutney", servings: 1, confidence: 0.7 },
      ],
    });
    expect(r.items.map((i) => i.kcal)).toEqual([174, 100, 70]);
    expect(r.totals.kcal).toBe(344);
    expect(r.kcal_low).toBeLessThan(344);
    expect(r.kcal_high).toBeGreaterThan(344);
    expect(r.confidence).toBe("high");
    expect(r.is_food).toBe(true);
  });
  it("keeps unknown foods with clamped model values and low confidence", () => {
    const r = normalizeAnalysis({ items: [{ food_id: "nope", name: "Mystery halwa", servings: 1, confidence: 0.3, kcal: 99999, protein: -5 }] });
    expect(r.items[0].food_id).toBeNull();
    expect(r.items[0].kcal).toBe(2500);
    expect(r.items[0].protein).toBe(0);
    expect(r.confidence).toBe("low");
    expect(r.kcal_high - r.kcal_low).toBeGreaterThan(1500);
  });
  it("rounds servings to the food's practical step", () => {
    const r = normalizeAnalysis({ items: [{ food_id: "idli", servings: 2.6 }, { food_id: "rice", servings: 1.3 }] });
    expect(r.items[0].qty).toBe(3);
    expect(r.items[1].qty).toBe(1.25);
  });
  it("handles non-food photos", () => {
    expect(normalizeAnalysis({ is_food: false, items: [] }).is_food).toBe(false);
  });
  it("extracts JSON from fenced replies", () => {
    expect(extractJson('Here:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(() => extractJson("no json")).toThrow();
  });
  it("prompt includes the food list and the hint", () => {
    const p = analysisPrompt("2 people shared");
    expect(p).toContain("idli | Idli");
    expect(p).toContain("2 people shared");
  });
});
