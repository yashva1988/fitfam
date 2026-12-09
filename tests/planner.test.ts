import { describe, it, expect } from "vitest";
import { computeTargets } from "@/lib/nutrition";
import { generateDayPlan, TEMPLATES, scaleTemplate, suggestFood, swapMeal, templateDiet, currentMealType } from "@/lib/planner";
import { FOOD_BY_ID, FOODS, searchFoods, matchFood, portionLabel, fmtQty } from "@/lib/foods";
import type { MealLog, Profile } from "@/lib/types";

const mealTimes = { breakfast: "08:00", mid_morning: "11:00", lunch: "13:30", evening_snack: "17:00", dinner: "20:30" };
const base = { diet_type: "nonveg" as const, allergies: [] as string[], medical_conditions: [] as string[], pantry: [] as string[], meal_times: mealTimes };
const tY = computeTargets({ sex: "male", age: 35, heightCm: 173, weightKg: 130, activity: "sedentary", pace: "steady" });
const tK = computeTargets({ sex: "female", age: 33, heightCm: 165, weightKg: 80, activity: "sedentary", pace: "steady" });

describe("food database", () => {
  it("has well-formed entries", () => {
    expect(FOODS.length).toBeGreaterThan(120);
    const ids = new Set<string>();
    for (const f of FOODS) {
      expect(ids.has(f.id)).toBe(false); ids.add(f.id);
      // energy from macros should be within a sensible band of stated kcal (Atwater 4/4/9)
      const est = f.p * 4 + f.c * 4 + f.f * 9;
      if (f.kcal > 20) expect(Math.abs(est - f.kcal) / f.kcal).toBeLessThan(0.25);
      expect(f.grams).toBeGreaterThan(0);
    }
  });
  it("every template references real foods with a scalable base", () => {
    for (const t of TEMPLATES) {
      for (const [id] of t.items) expect(FOOD_BY_ID[id], `${t.id}:${id}`).toBeTruthy();
      expect(t.items.some((i) => i[2]), t.id).toBe(true);
    }
  });
  it("search works in English, Tamil and aliases", () => {
    expect(searchFoods("idli")[0].id).toBe("idli");
    expect(searchFoods("இட்லி")[0].id).toBe("idli");
    expect(searchFoods("thayir")[0].id).toBe("curd");
    expect(matchFood("chettinad chicken gravy")?.id).toBe("chicken_curry");
    expect(matchFood("coconut chutney")?.id).toBe("coconut_chutney");
  });
  it("formats practical portions", () => {
    expect(fmtQty(1.25)).toBe("1¼");
    expect(portionLabel(FOOD_BY_ID.idli, 3)).toBe("3 idlis");
    expect(portionLabel(FOOD_BY_ID.coconut_chutney, 1)).toBe("2 tbsp");
    expect(portionLabel(FOOD_BY_ID.rice, 1.25)).toBe("1¼ cups");
  });
});

describe("meal planner", () => {
  it("builds a full day near the calorie target for both users", () => {
    for (const [t, key] of [[tY, "y"], [tK, "k"]] as const) {
      for (let d = 1; d <= 14; d++) {
        const day = `2026-12-${String(d).padStart(2, "0")}`;
        const p = generateDayPlan({ day, userKey: key, targets: t, profile: base });
        expect(p.meals).toHaveLength(5);
        const diff = Math.abs(p.totals.kcal - t.calories) / t.calories;
        expect(diff, `${key} ${day} ${p.totals.kcal} vs ${t.calories}`).toBeLessThan(0.15);
        expect(p.totals.protein).toBeGreaterThan(t.protein * 0.7);
        for (const m of p.meals) expect(m.alternatives.length).toBe(2);
      }
    }
  });
  it("plans differ across days but are stable for the same day", () => {
    const a = generateDayPlan({ day: "2026-12-09", userKey: "y", targets: tY, profile: base });
    const b = generateDayPlan({ day: "2026-12-09", userKey: "y", targets: tY, profile: base });
    expect(a.meals.map((m) => m.template_id)).toEqual(b.meals.map((m) => m.template_id));
    const days = new Set(Array.from({ length: 7 }, (_, i) => generateDayPlan({ day: `2026-12-1${i}`, userKey: "y", targets: tY, profile: base }).meals[0].template_id));
    expect(days.size).toBeGreaterThan(2);
  });
  it("respects vegetarian diet and allergies", () => {
    for (let d = 1; d <= 10; d++) {
      const p = generateDayPlan({ day: `2026-11-${String(d).padStart(2, "0")}`, userKey: "v", targets: tK, profile: { ...base, diet_type: "veg", allergies: ["dairy", "peanut"] } });
      for (const m of [...p.meals, ...p.meals.flatMap((x) => x.alternatives)] as { items: { food_id: string }[] }[]) {
        for (const it of m.items) {
          const f = FOOD_BY_ID[it.food_id];
          expect(f.diet).toBe("veg");
          expect(f.allergens).not.toContain("dairy");
          expect(f.allergens).not.toContain("peanut");
        }
      }
    }
  });
  it("eggetarian never gets meat or fish", () => {
    const p = generateDayPlan({ day: "2026-12-01", userKey: "e", targets: tK, profile: { ...base, diet_type: "egg" } });
    expect(p.meals.every((m) => templateDiet(TEMPLATES.find((t) => t.id === m.template_id)!) !== "nonveg")).toBe(true);
  });
  it("scales in practical steps", () => {
    const t = TEMPLATES.find((x) => x.id === "b_idli_sambar")!;
    const o = scaleTemplate(t, 540);
    const idli = o.items.find((i) => i.food_id === "idli")!;
    expect(Number.isInteger(idli.qty)).toBe(true);
    expect(o.totals.kcal).toBeGreaterThan(450);
    expect(o.totals.kcal).toBeLessThan(620);
  });
  it("swap keeps the replaced meal as an alternative", () => {
    const p = generateDayPlan({ day: "2026-12-09", userKey: "y", targets: tY, profile: base });
    const before = p.meals[0].template_id;
    const s = swapMeal(p, "breakfast", 0);
    expect(s.meals[0].template_id).not.toBe(before);
    expect(s.meals[0].alternatives.map((a) => a.template_id)).toContain(before);
  });
});

describe("what can I eat", () => {
  const mk = (meal_type: MealLog["meal_type"], kcal: number, protein: number, food_id = "idli"): MealLog => ({
    id: "x", day: "2026-12-09", meal_type, logged_at: "", source: "manual", title: "", kcal, protein, carbs: 0, fat: 0, fibre: 0,
    items: [{ name: "x", food_id, qty: 1, unit: "", kcal, protein, carbs: 0, fat: 0, fibre: 0 }],
  });
  it("picks the meal by time of day", () => {
    expect(currentMealType(new Date("2026-12-09T13:10:00"), mealTimes, [])).toBe("lunch");
    expect(currentMealType(new Date("2026-12-09T07:40:00"), mealTimes, [])).toBe("breakfast");
    expect(currentMealType(new Date("2026-12-09T21:00:00"), mealTimes, ["dinner"])).not.toBe("dinner");
  });
  it("fits remaining calories and avoids repeating today's food", () => {
    const s = suggestFood({ now: new Date("2026-12-09T20:00:00"), targets: tY, profile: base, todayMeals: [mk("breakfast", 500, 18), mk("lunch", 700, 30, "rice")] });
    expect(s.meal_type).toBe("dinner");
    expect(s.options.length).toBeGreaterThan(0);
    for (const o of s.options) expect(o.totals.kcal).toBeLessThanOrEqual(s.budget * 1.3);
    expect(s.options[0].items[0].food_id).not.toBe("idli");
  });
  it("is kind when the target is already reached", () => {
    const s = suggestFood({ now: new Date("2026-12-09T21:00:00"), targets: tK, profile: base, todayMeals: [mk("lunch", 1800, 60)] });
    expect(s.light).toBe(true);
    expect(s.message).toMatch(/okay/);
    expect(s.options.every((o) => o.totals.kcal < 80)).toBe(true);
  });
});

describe("variety", () => {
  it("never repeats the same main dish within a day", () => {
    for (let d = 1; d <= 28; d++) {
      for (const diet of ["veg", "egg", "nonveg"] as const) {
        const p = generateDayPlan({ day: `2026-11-${String(d).padStart(2, "0")}`, userKey: "x", targets: tY, profile: { ...base, diet_type: diet } });
        const mains = p.meals.map((m) => m.items[0].food_id);
        expect(new Set(mains).size, mains.join()).toBe(mains.length);
      }
    }
  });
});
