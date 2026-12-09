export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type DietType = "veg" | "egg" | "nonveg";
export type Pace = "gentle" | "steady" | "active";
export type MealType = "breakfast" | "mid_morning" | "lunch" | "evening_snack" | "dinner";
export type ReminderKind = MealType | "water" | "exercise" | "weigh_in";

export const MEAL_TYPES: MealType[] = ["breakfast", "mid_morning", "lunch", "evening_snack", "dinner"];
export const MEAL_LABEL: Record<MealType, string> = {
  breakfast: "Breakfast",
  mid_morning: "Mid-morning snack",
  lunch: "Lunch",
  evening_snack: "Evening snack",
  dinner: "Dinner",
};
export const MEAL_EMOJI: Record<MealType, string> = {
  breakfast: "🌅",
  mid_morning: "🍎",
  lunch: "🍛",
  evening_snack: "☕",
  dinner: "🌙",
};

export interface Profile {
  id: string;
  display_name: string;
  sex: Sex | null;
  age: number | null;
  height_cm: number | null;
  start_weight_kg: number | null;
  target_weight_kg: number | null;
  activity_level: ActivityLevel;
  diet_type: DietType;
  medical_conditions: string[];
  medications: string | null;
  allergies: string[];
  restrictions: string | null;
  wake_time: string;
  sleep_time: string;
  meal_times: Record<MealType, string>;
  exercise_prefs: string[];
  pace: Pace;
  calorie_target_override: number | null;
  water_target_ml: number | null;
  pantry: string[];
  timezone: string;
  family_id: string | null;
  share_progress: boolean;
  onboarded: boolean;
}

/** One line of a logged meal. Nutrition values are for the whole line (qty already applied). */
export interface MealItem {
  name: string;
  food_id?: string | null;
  qty: number;
  unit: string;
  grams?: number | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  confidence?: number; // 0..1 (photo estimates)
}

export interface MealLog {
  id: string;
  day: string;
  meal_type: MealType;
  logged_at: string;
  source: "photo" | "manual" | "plan" | "suggestion";
  title: string | null;
  items: MealItem[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  kcal_low?: number | null;
  kcal_high?: number | null;
  confidence?: "high" | "medium" | "low" | null;
  notes?: string | null;
}

export interface WaterLog { id: string; day: string; amount_ml: number; logged_at: string }
export interface WeightLog { id: string; day: string; weight_kg: number; note?: string | null }
export interface ActivityLog {
  id: string; day: string; kind: string; minutes: number; steps?: number | null; kcal_burned?: number | null; logged_at: string;
}
export interface Reminder {
  id: string;
  kind: ReminderKind;
  label: string;
  time: string; // HH:MM
  end_time?: string | null;
  interval_min?: number | null;
  days: number[];
  enabled: boolean;
}
export interface DailySummary {
  day: string; score: number; kcal: number; protein: number; water_ml: number;
  activity_min: number; meals_logged: number; water_met: boolean;
}
export interface CustomFood {
  id: string; name: string; serving_label: string; serving_g: number | null; kcal: number;
  protein: number; carbs: number; fat: number; fibre: number; state: "raw" | "cooked";
}
export interface FamilyMemberStat {
  user_id: string; display_name: string; is_me: boolean; days_logged: number; avg_score: number;
  water_days: number; active_minutes: number; pct_lost: number | null;
}
export interface Family { id: string; name: string; invite_code: string }
