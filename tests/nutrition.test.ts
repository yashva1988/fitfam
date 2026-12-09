import { describe, it, expect } from "vitest";
import { bmi, bmiCategory, computeTargets, safetyAdvice, suggestedTarget, minHealthyWeight, activityKcal } from "@/lib/nutrition";

describe("nutrition targets", () => {
  it("BMI for Yashvanth (173 cm, 130 kg) and Keerthana (165 cm, 80 kg)", () => {
    expect(bmi(130, 173)).toBeCloseTo(43.4, 1);
    expect(bmi(80, 165)).toBeCloseTo(29.4, 1);
    expect(bmiCategory(43.4).band).toBe("obese2");
    expect(bmiCategory(29.4).band).toBe("obese1");
    expect(bmiCategory(22).band).toBe("normal");
    expect(bmiCategory(24).band).toBe("over");
  });

  it("Yashvanth: moderate deficit, never extreme", () => {
    const t = computeTargets({ sex: "male", age: 35, heightCm: 173, weightKg: 130, activity: "sedentary", pace: "steady" });
    expect(t.bmr).toBe(2211);
    expect(t.tdee).toBe(2654);
    expect(t.calories).toBe(2150);
    expect(t.deficit).toBeLessThanOrEqual(t.tdee * 0.25);
    expect(t.calories).toBeGreaterThanOrEqual(1500);
    expect(t.weeklyLossKg).toBeGreaterThan(0.4);
    expect(t.weeklyLossKg).toBeLessThan(0.6);
    // protein from adjusted body weight, not 130 kg
    expect(t.protein).toBeGreaterThanOrEqual(105);
    expect(t.protein).toBeLessThanOrEqual(120);
    expect(t.waterMl).toBeLessThanOrEqual(3500);
    expect(t.waterMl).toBeGreaterThanOrEqual(2000);
  });

  it("Keerthana: respects female floor of 1200", () => {
    const t = computeTargets({ sex: "female", age: 33, heightCm: 165, weightKg: 80, activity: "sedentary", pace: "active" });
    expect(t.calories).toBeGreaterThanOrEqual(1200);
    expect(t.deficit).toBeLessThanOrEqual(Math.round(t.tdee * 0.25) + 1);
    expect(t.protein).toBeGreaterThan(60);
  });

  it("floors small bodies and blocks deficits in pregnancy / underweight", () => {
    const small = computeTargets({ sex: "female", age: 60, heightCm: 150, weightKg: 58, activity: "sedentary", pace: "active" });
    expect(small.calories).toBeGreaterThanOrEqual(1200);
    const preg = computeTargets({ sex: "female", age: 30, heightCm: 160, weightKg: 75, activity: "light", pace: "active", conditions: ["pregnant"] });
    expect(preg.maintenanceOnly).toBe(true);
    expect(preg.deficit).toBe(0);
    const under = computeTargets({ sex: "female", age: 30, heightCm: 165, weightKg: 48, activity: "light", pace: "steady" });
    expect(under.deficit).toBe(0);
  });

  it("override cannot go below the safety floor", () => {
    const t = computeTargets({ sex: "male", age: 35, heightCm: 173, weightKg: 130, activity: "sedentary", pace: "steady", calorieOverride: 1000 });
    expect(t.calories).toBeGreaterThanOrEqual(1500);
  });

  it("kidney disease lowers protein and adds a note", () => {
    const t = computeTargets({ sex: "male", age: 50, heightCm: 173, weightKg: 100, activity: "sedentary", pace: "steady", conditions: ["kidney"] });
    const n = computeTargets({ sex: "male", age: 50, heightCm: 173, weightKg: 100, activity: "sedentary", pace: "steady" });
    expect(t.protein).toBeLessThan(n.protein);
    expect(t.notes.join(" ")).toMatch(/nephrologist/);
  });

  it("recommends medical supervision for severe obesity", () => {
    const a = safetyAdvice({ medical_conditions: [], medications: null }, 43.4);
    expect(a[0].level).toBe("supervise");
    const b = safetyAdvice({ medical_conditions: [], medications: null }, 29.4);
    expect(b.some((x) => x.level === "supervise")).toBe(false);
    const c = safetyAdvice({ medical_conditions: ["diabetes"], medications: "metformin" }, 31);
    expect(c.some((x) => x.level === "supervise")).toBe(true);
    expect(c.some((x) => x.title.includes("Diabetes"))).toBe(true);
  });

  it("suggested target is a realistic 10% milestone and never below healthy BMI", () => {
    expect(suggestedTarget("male", 173, 130)).toBe(117);
    expect(suggestedTarget("female", 165, 55)).toBe(minHealthyWeight(165));
  });

  it("activity calories are estimated with METs", () => {
    expect(activityKcal("walk", 30, 130)).toBe(239);
  });
});
