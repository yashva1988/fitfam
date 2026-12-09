import type { ActivityLevel, Pace, Profile, Sex } from "./types";

/**
 * Evidence-based targets.
 *  - BMR: Mifflin–St Jeor (validated in adults with obesity).
 *  - BMI categories: WHO Asia-Pacific / ICMR cut-offs used for Indian adults (overweight ≥23, obese ≥25).
 *  - Deficit: 300–750 kcal/day, never more than 25% of TDEE, never below a safety floor.
 *  - Protein: 1.2 g/kg of adjusted body weight (avoids over-prescribing at high body weight).
 *  - Fibre: 14 g per 1000 kcal.
 *  - Water: ~30 ml/kg adjusted body weight, clamped to 2–3.5 L (never forced).
 */

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};
export const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sedentary: "Mostly sitting (desk job, little exercise)",
  light: "Light (walks / exercise 1–3 days a week)",
  moderate: "Moderate (exercise 3–5 days a week)",
  active: "Very active (hard exercise 6–7 days)",
};
export const PACE_DEFICIT: Record<Pace, number> = { gentle: 300, steady: 500, active: 750 };
export const PACE_LABEL: Record<Pace, string> = {
  gentle: "Gentle (~0.25–0.3 kg/week)",
  steady: "Steady (~0.5 kg/week) – recommended",
  active: "Active (~0.6–0.75 kg/week)",
};

export const CALORIE_FLOOR: Record<Sex, number> = { male: 1500, female: 1200 };

export const CONDITIONS = [
  { key: "diabetes", label: "Diabetes / pre-diabetes" },
  { key: "hypertension", label: "High blood pressure" },
  { key: "thyroid", label: "Thyroid (hypo/hyper)" },
  { key: "pcos", label: "PCOS / PCOD" },
  { key: "cholesterol", label: "High cholesterol" },
  { key: "fatty_liver", label: "Fatty liver" },
  { key: "heart", label: "Heart disease" },
  { key: "kidney", label: "Kidney disease" },
  { key: "sleep_apnea", label: "Sleep apnoea" },
  { key: "joint_pain", label: "Knee / back pain" },
  { key: "pregnant", label: "Pregnant or breastfeeding" },
] as const;

export const ALLERGENS = [
  { key: "peanut", label: "Peanut" },
  { key: "tree_nut", label: "Tree nuts" },
  { key: "dairy", label: "Milk / dairy" },
  { key: "egg", label: "Egg" },
  { key: "fish", label: "Fish" },
  { key: "shellfish", label: "Prawn / shellfish" },
  { key: "gluten", label: "Wheat / gluten" },
  { key: "soy", label: "Soy" },
] as const;

export function round(n: number, step = 1) {
  return Math.round(n / step) * step;
}

export function bmi(weightKg: number, heightCm: number) {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export type BmiBand = { label: string; color: string; band: "under" | "normal" | "over" | "obese1" | "obese2" };
/** Asia-Pacific (WHO 2000) / ICMR classification for Indian adults. */
export function bmiCategory(b: number): BmiBand {
  if (b < 18.5) return { label: "Underweight", color: "#0ea5e9", band: "under" };
  if (b < 23) return { label: "Healthy range", color: "#16a34a", band: "normal" };
  if (b < 25) return { label: "Overweight", color: "#eab308", band: "over" };
  if (b < 30) return { label: "Obese (class I)", color: "#f97316", band: "obese1" };
  return { label: "Obese (class II)", color: "#ef4444", band: "obese2" };
}

/** Devine ideal body weight (kg). */
export function idealBodyWeight(sex: Sex, heightCm: number) {
  const inchesOver5ft = Math.max(0, heightCm / 2.54 - 60);
  return (sex === "male" ? 50 : 45.5) + 2.3 * inchesOver5ft;
}

/** Adjusted body weight – used for protein & water when BMI ≥ 25. */
export function adjustedBodyWeight(sex: Sex, heightCm: number, weightKg: number) {
  const ibw = idealBodyWeight(sex, heightCm);
  if (bmi(weightKg, heightCm) < 25 || weightKg <= ibw) return weightKg;
  return ibw + 0.4 * (weightKg - ibw);
}

export function bmrMifflin(sex: Sex, weightKg: number, heightCm: number, age: number) {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

/** Lowest healthy target weight for this height (BMI 18.5), rounded up. */
export function minHealthyWeight(heightCm: number) {
  const m = heightCm / 100;
  return Math.ceil(18.5 * m * m);
}
/** Upper weight of the Asian healthy BMI range (22.9). */
export function upperHealthyWeight(heightCm: number) {
  const m = heightCm / 100;
  return Math.floor(22.9 * m * m);
}

export interface Targets {
  bmi: number;
  bmiBand: BmiBand;
  bmr: number;
  tdee: number;
  calories: number;
  deficit: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  waterMl: number;
  weeklyLossKg: number;
  maintenanceOnly: boolean;
  flooredAt: number | null;
  notes: string[];
}

export interface TargetInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  pace: Pace;
  conditions?: string[];
  calorieOverride?: number | null;
  waterOverride?: number | null;
}

export function computeTargets(i: TargetInput): Targets {
  const conditions = i.conditions ?? [];
  const notes: string[] = [];
  const b = bmi(i.weightKg, i.heightCm);
  const band = bmiCategory(b);
  const bmr = bmrMifflin(i.sex, i.weightKg, i.heightCm, i.age);
  const tdee = bmr * ACTIVITY_FACTORS[i.activity];

  const pregnant = conditions.includes("pregnant");
  const maintenanceOnly = pregnant || b < 18.5;
  let deficit = 0;
  if (!maintenanceOnly) {
    deficit = Math.min(PACE_DEFICIT[i.pace], 0.25 * tdee);
    // close to a healthy weight → smaller deficit
    if (b < 25) deficit = Math.min(deficit, 300);
  }
  if (pregnant) notes.push("Weight-loss mode is off during pregnancy / breastfeeding. Follow your obstetrician's advice.");
  if (b < 18.5) notes.push("Your BMI is below the healthy range, so FitFam will not set a calorie deficit.");

  let calories = tdee - deficit;
  const floor = CALORIE_FLOOR[i.sex];
  let flooredAt: number | null = null;
  if (calories < floor && !maintenanceOnly) {
    calories = Math.min(floor, tdee);
    flooredAt = floor;
    notes.push(`Calories are kept at or above ${floor} kcal/day for safety.`);
  }
  calories = round(calories, 50);
  // rounding must never push the deficit past the 25% cap
  if (!maintenanceOnly && tdee - calories > 0.25 * tdee) calories = Math.ceil((tdee * 0.75) / 50) * 50;
  if (i.calorieOverride) {
    calories = Math.max(maintenanceOnly ? round(tdee, 50) : Math.min(floor, round(tdee, 50)), i.calorieOverride);
    notes.push("Using your custom calorie target.");
  }
  deficit = Math.max(0, round(tdee - calories));

  const abw = adjustedBodyWeight(i.sex, i.heightCm, i.weightKg);
  let proteinPerKg = 1.2;
  if (conditions.includes("kidney")) {
    proteinPerKg = 0.8;
    notes.push("Kidney disease: protein is set conservatively (0.8 g/kg). Your nephrologist's advice comes first.");
  }
  const protein = round(abw * proteinPerKg, 5);
  const fat = round((calories * 0.27) / 9, 5);
  const carbs = round((calories - protein * 4 - fat * 9) / 4, 5);
  const fibre = round((calories / 1000) * 14);

  let waterMl = round(Math.min(3500, Math.max(2000, abw * 30)), 250);
  if (conditions.includes("kidney") || conditions.includes("heart")) {
    notes.push("Heart or kidney conditions may need a fluid limit – set your water target to your doctor's advice.");
  }
  if (i.waterOverride) waterMl = i.waterOverride;

  const weeklyLossKg = Math.round(((deficit * 7) / 7700) * 100) / 100;
  if (conditions.includes("diabetes")) notes.push("Diabetes: plans favour millets, dal and vegetables; keep rice to the portion shown. Check sugars as advised by your doctor, especially if you take insulin or sulfonylureas.");
  if (conditions.includes("hypertension")) notes.push("High BP: go easy on salt, pickles, appalam and podi.");

  return {
    bmi: Math.round(b * 10) / 10,
    bmiBand: band,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories,
    deficit,
    protein,
    carbs,
    fat,
    fibre,
    waterMl,
    weeklyLossKg,
    maintenanceOnly,
    flooredAt,
    notes,
  };
}

export function targetsForProfile(p: Profile, currentWeight?: number | null): Targets | null {
  if (!p.sex || !p.age || !p.height_cm || !p.start_weight_kg) return null;
  return computeTargets({
    sex: p.sex,
    age: p.age,
    heightCm: Number(p.height_cm),
    weightKg: Number(currentWeight ?? p.start_weight_kg),
    activity: p.activity_level,
    pace: p.pace,
    conditions: p.medical_conditions,
    calorieOverride: p.calorie_target_override,
    waterOverride: p.water_target_ml,
  });
}

export type SafetyLevel = "info" | "caution" | "supervise";
export interface SafetyAdvice { level: SafetyLevel; title: string; message: string }

/** Medical-safety guidance shown on the dashboard and onboarding. */
export function safetyAdvice(p: Pick<Profile, "medical_conditions" | "medications">, bmiValue: number): SafetyAdvice[] {
  const out: SafetyAdvice[] = [];
  const c = p.medical_conditions ?? [];
  const serious = ["diabetes", "heart", "kidney", "pregnant", "hypertension", "sleep_apnea", "fatty_liver"].filter((k) => c.includes(k));
  if (bmiValue >= 35 || (bmiValue >= 30 && serious.length > 0) || c.includes("kidney") || c.includes("heart") || c.includes("pregnant")) {
    out.push({
      level: "supervise",
      title: "Please lose weight with your doctor's support",
      message:
        "At your BMI or with your health conditions, a doctor should check your blood sugar, BP, thyroid, liver and kidney tests before and during weight loss. FitFam's plan is a gentle, food-first guide – not a substitute for medical care.",
    });
  }
  if (c.includes("diabetes") && (p.medications ?? "").trim()) {
    out.push({
      level: "caution",
      title: "Diabetes medicines and lower calories",
      message:
        "Eating less can lower blood sugar. If you take insulin or sugar-lowering tablets, ask your doctor whether doses need adjusting, and watch for shakiness, sweating or dizziness.",
    });
  }
  out.push({
    level: "info",
    title: "Safe & steady",
    message:
      "Aim for 0.25–0.75 kg per week. Stop and see a doctor if you feel faint, have chest pain, palpitations or unusual breathlessness during exercise.",
  });
  return out;
}

/** Projected weeks to reach target at the planned weekly loss. */
export function projectWeeks(currentKg: number, targetKg: number, weeklyLossKg: number) {
  if (!weeklyLossKg || currentKg <= targetKg) return 0;
  return Math.ceil((currentKg - targetKg) / weeklyLossKg);
}

/** Suggest a realistic first milestone: 5–10% of starting weight, not below the healthy minimum. */
export function suggestedTarget(sex: Sex, heightCm: number, weightKg: number) {
  const tenPct = Math.round(weightKg * 0.9);
  return Math.max(tenPct, minHealthyWeight(heightCm), sex === "male" ? 50 : 45);
}

export const ACTIVITY_TYPES = [
  { key: "walk", label: "Walking", emoji: "🚶", met: 3.5 },
  { key: "brisk_walk", label: "Brisk walk", emoji: "🚶‍♂️", met: 4.3 },
  { key: "yoga", label: "Yoga", emoji: "🧘", met: 2.5 },
  { key: "cycling", label: "Cycling", emoji: "🚴", met: 6.8 },
  { key: "strength", label: "Strength training", emoji: "🏋️", met: 5.0 },
  { key: "swimming", label: "Swimming", emoji: "🏊", met: 6.0 },
  { key: "dance", label: "Dance / Zumba", emoji: "💃", met: 5.0 },
  { key: "household", label: "Housework / gardening", emoji: "🧹", met: 3.3 },
  { key: "sport", label: "Badminton / cricket", emoji: "🏸", met: 5.5 },
] as const;

/** kcal burned = MET × 3.5 × kg / 200 × minutes (ACSM). Shown as an estimate only. */
export function activityKcal(kind: string, minutes: number, weightKg: number) {
  const met = ACTIVITY_TYPES.find((a) => a.key === kind)?.met ?? 3.5;
  return Math.round(((met * 3.5 * weightKg) / 200) * minutes);
}
