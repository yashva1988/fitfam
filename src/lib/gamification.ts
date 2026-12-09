import type { ActivityLog, DailySummary, MealLog, WeightLog } from "./types";
import { addDays, weekStart } from "./dates";

export interface DayContext {
  meals: MealLog[];
  waterMl: number;
  waterTarget: number;
  activityMin: number;
  kcal: number;
  kcalTarget: number;
  protein: number;
  proteinTarget: number;
}

export interface Challenge {
  key: string;
  title: string;
  emoji: string;
  auto?: (c: DayContext) => boolean;
}

const has = (c: DayContext, ids: string[]) => c.meals.some((m) => m.items.some((i) => i.food_id && ids.includes(i.food_id)));

export const CHALLENGES: Challenge[] = [
  { key: "water_goal", title: "Reach your water goal", emoji: "💧", auto: (c) => c.waterMl >= c.waterTarget },
  { key: "three_meals", title: "Log breakfast, lunch & dinner", emoji: "📝", auto: (c) => ["breakfast", "lunch", "dinner"].every((t) => c.meals.some((m) => m.meal_type === t)) },
  { key: "protein_goal", title: "Hit 80% of your protein", emoji: "💪", auto: (c) => c.protein >= c.proteinTarget * 0.8 },
  { key: "move_20", title: "Move for 20+ minutes", emoji: "🚶", auto: (c) => c.activityMin >= 20 },
  { key: "keerai", title: "Add keerai / greens to a meal", emoji: "🥬", auto: (c) => has(c, ["keerai", "murungai_soup"]) },
  { key: "millet", title: "Try a millet or ragi meal", emoji: "🌾", auto: (c) => has(c, ["millet_rice", "barnyard_rice", "millet_upma", "millet_pongal", "ragi_dosa", "ragi_idli", "ragi_roti", "ragi_puttu", "ragi_koozh"]) },
  { key: "fruit", title: "Have a whole fruit as a snack", emoji: "🍎", auto: (c) => has(c, ["guava", "apple", "papaya", "orange", "banana_small", "banana", "pomegranate", "watermelon", "pineapple"]) },
  { key: "buttermilk", title: "Swap one snack for buttermilk", emoji: "🥛", auto: (c) => has(c, ["buttermilk"]) },
  { key: "sundal", title: "Have a sundal or sprouts", emoji: "🫘", auto: (c) => has(c, ["chana_sundal", "black_chana_sundal", "green_gram_sundal", "sprouts_salad"]) },
  { key: "no_fried", title: "Skip fried snacks today", emoji: "🚫" },
  { key: "half_plate", title: "Make half your lunch plate vegetables", emoji: "🥗" },
  { key: "less_sugar", title: "Coffee / tea with half the sugar", emoji: "☕" },
  { key: "mindful", title: "Eat one meal without phone or TV", emoji: "🧘" },
  { key: "early_dinner", title: "Finish dinner 2 hours before bed", emoji: "🌙" },
  { key: "stairs", title: "Take the stairs at least once", emoji: "🪜" },
  { key: "sleep", title: "Go to bed on time", emoji: "😴" },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Three challenges per day – one auto-tracked habit, one food swap, one lifestyle habit. */
export function challengesForDay(day: string, userKey = ""): Challenge[] {
  const h = hash(day + userKey);
  const habits = CHALLENGES.slice(0, 4);
  const food = CHALLENGES.slice(4, 9);
  const life = CHALLENGES.slice(9);
  return [habits[h % habits.length], food[(h >> 3) % food.length], life[(h >> 6) % life.length]];
}

export interface ScoreBreakdown { label: string; got: number; max: number }

/** 0–100 daily completion score. Rewards logging and healthy habits, never punishes. */
export function dailyScore(c: DayContext, challengesDone: number, challengeCount = 3) {
  const parts: ScoreBreakdown[] = [];
  const mainMeals = ["breakfast", "lunch", "dinner"].filter((t) => c.meals.some((m) => m.meal_type === t)).length;
  parts.push({ label: "Meals logged", got: mainMeals * 10, max: 30 });
  const ratio = c.kcalTarget ? c.kcal / c.kcalTarget : 0;
  const inRange = ratio >= 0.8 && ratio <= 1.1 ? 20 : ratio >= 0.6 && ratio <= 1.25 ? 10 : 0;
  parts.push({ label: "Calories near target", got: mainMeals >= 2 ? inRange : 0, max: 20 });
  parts.push({ label: "Protein", got: Math.round(Math.min(1, c.protein / Math.max(1, c.proteinTarget * 0.8)) * 15), max: 15 });
  parts.push({ label: "Water", got: Math.round(Math.min(1, c.waterMl / Math.max(1, c.waterTarget)) * 15), max: 15 });
  parts.push({ label: "Movement", got: Math.round(Math.min(1, c.activityMin / 30) * 10), max: 10 });
  parts.push({ label: "Challenges", got: Math.round((Math.min(challengesDone, challengeCount) / challengeCount) * 10), max: 10 });
  return { score: Math.min(100, parts.reduce((a, p) => a + p.got, 0)), parts };
}

/** Consecutive days with at least one logged meal, ending today (or yesterday if today is still empty). */
export function loggingStreak(summaries: Pick<DailySummary, "day" | "meals_logged">[], today: string) {
  const logged = new Set(summaries.filter((s) => s.meals_logged > 0).map((s) => s.day));
  let d = logged.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (logged.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
export function waterStreak(summaries: Pick<DailySummary, "day" | "water_met">[], today: string) {
  const met = new Set(summaries.filter((s) => s.water_met).map((s) => s.day));
  let d = met.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (met.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export interface Badge { key: string; title: string; emoji: string; desc: string }
export const BADGES: Badge[] = [
  { key: "first_meal", title: "First Bite", emoji: "🍽️", desc: "Logged your first meal" },
  { key: "first_snap", title: "Snap Star", emoji: "📸", desc: "Logged a meal from a photo" },
  { key: "streak_3", title: "On a Roll", emoji: "🔥", desc: "3-day logging streak" },
  { key: "streak_7", title: "Week Warrior", emoji: "🏅", desc: "7-day logging streak" },
  { key: "streak_30", title: "Habit Hero", emoji: "🏆", desc: "30-day logging streak" },
  { key: "hydration_7", title: "Hydration Hero", emoji: "💧", desc: "Met your water goal on 7 days" },
  { key: "perfect_day", title: "Perfect Day", emoji: "🌟", desc: "Scored 90+ in a day" },
  { key: "protein_5", title: "Protein Pro", emoji: "💪", desc: "Hit your protein goal on 5 days" },
  { key: "mover_150", title: "Mover", emoji: "🚶", desc: "150 active minutes in a week" },
  { key: "weigh_4", title: "Steady Tracker", emoji: "⚖️", desc: "Weighed in during 4 different weeks" },
  { key: "lost_1", title: "First Kilo", emoji: "🎈", desc: "1 kg down – great start" },
  { key: "lost_5", title: "Five Down", emoji: "🎉", desc: "5 kg lost steadily" },
  { key: "pct_5", title: "5% Milestone", emoji: "🩺", desc: "5% of starting weight – real health benefits begin here" },
  { key: "pct_10", title: "10% Milestone", emoji: "👑", desc: "10% of starting weight lost" },
];

export function evaluateBadges(s: {
  meals: Pick<MealLog, "source">[]; summaries: DailySummary[]; weights: WeightLog[]; startWeight: number | null;
  proteinTarget: number; activities: Pick<ActivityLog, "day" | "minutes">[]; today: string;
}): string[] {
  const out: string[] = [];
  if (s.meals.length) out.push("first_meal");
  if (s.meals.some((m) => m.source === "photo")) out.push("first_snap");
  // best streak ever
  const days = new Set(s.summaries.filter((d) => d.meals_logged > 0).map((d) => d.day));
  let best = 0;
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue;
    let n = 0, x = d;
    while (days.has(x)) { n++; x = addDays(x, 1); }
    best = Math.max(best, n);
  }
  if (best >= 3) out.push("streak_3");
  if (best >= 7) out.push("streak_7");
  if (best >= 30) out.push("streak_30");
  if (s.summaries.filter((d) => d.water_met).length >= 7) out.push("hydration_7");
  if (s.summaries.some((d) => d.score >= 90)) out.push("perfect_day");
  if (s.summaries.filter((d) => d.protein >= s.proteinTarget * 0.9).length >= 5) out.push("protein_5");
  const weekAgo = addDays(s.today, -6);
  if (s.activities.filter((a) => a.day >= weekAgo).reduce((a, b) => a + b.minutes, 0) >= 150) out.push("mover_150");
  if (new Set(s.weights.map((w) => weekStart(w.day))).size >= 4) out.push("weigh_4");
  if (s.startWeight && s.weights.length) {
    const latest = [...s.weights].sort((a, b) => a.day.localeCompare(b.day)).at(-1)!.weight_kg;
    const lost = s.startWeight - latest;
    if (lost >= 1) out.push("lost_1");
    if (lost >= 5) out.push("lost_5");
    if (lost >= s.startWeight * 0.05) out.push("pct_5");
    if (lost >= s.startWeight * 0.1) out.push("pct_10");
  }
  return out;
}

export interface WeekChange { week: string; avg: number; change: number | null }
/** Average weight per week and week-over-week change. */
export function weeklyChanges(weights: WeightLog[]): WeekChange[] {
  const byWeek = new Map<string, number[]>();
  for (const w of weights) {
    const k = weekStart(w.day);
    byWeek.set(k, [...(byWeek.get(k) ?? []), Number(w.weight_kg)]);
  }
  const weeks = [...byWeek.keys()].sort();
  return weeks.map((wk, i) => {
    const vals = byWeek.get(wk)!;
    const avg = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    const prev = i > 0 ? byWeek.get(weeks[i - 1])! : null;
    const prevAvg = prev ? prev.reduce((a, b) => a + b, 0) / prev.length : null;
    return { week: wk, avg, change: prevAvg === null ? null : Math.round((avg - prevAvg) * 10) / 10 };
  });
}
export function monthlyChanges(weights: WeightLog[]) {
  const byMonth = new Map<string, number[]>();
  for (const w of weights) byMonth.set(w.day.slice(0, 7), [...(byMonth.get(w.day.slice(0, 7)) ?? []), Number(w.weight_kg)]);
  const months = [...byMonth.keys()].sort();
  return months.map((m, i) => {
    const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const a = avg(byMonth.get(m)!);
    const prev = i > 0 ? avg(byMonth.get(months[i - 1])!) : null;
    return { month: m, avg: Math.round(a * 10) / 10, change: prev === null ? null : Math.round((a - prev) * 10) / 10 };
  });
}

/**
 * Pace check. Losing faster than ~1% of body weight a week (or 1.5 kg) for two weeks running
 * is not celebrated – we gently suggest eating a bit more and checking with a doctor.
 */
export function paceCheck(changes: WeekChange[], currentWeight: number) {
  const recent = changes.slice(-2).filter((c) => c.change !== null) as { change: number }[];
  const limit = Math.max(1.0, Math.min(1.5, currentWeight * 0.01));
  const fast = recent.length >= 2 && recent.every((c) => -c.change > limit);
  const veryFastOnce = recent.length >= 1 && -recent[recent.length - 1].change > 2.5;
  if (fast || veryFastOnce) {
    return {
      status: "fast" as const,
      message: "You're losing faster than the safe range. Please don't skip meals – eat your full plan, include protein, and check in with your doctor if this continues.",
    };
  }
  if (recent.length && recent[recent.length - 1].change > 0.5) {
    return { status: "up" as const, message: "Weight goes up and down with water, salt and hormones. Look at the monthly trend – consistency wins." };
  }
  return { status: "steady" as const, message: "Steady, sustainable progress – exactly what we want." };
}

const MESSAGES = {
  morning: ["Good morning! Small steps every day add up 🌱", "Vanakkam! A good breakfast sets up a great day ☀️", "New day, fresh start. You've got this 💪"],
  afternoon: ["Halfway through the day – keep sipping water 💧", "Lunch plate tip: half veggies, a quarter rice, a quarter protein 🍛", "Nice going! Every logged meal teaches you something."],
  evening: ["Evening walk + light dinner = better sleep 🌙", "Proud of the effort you put in today 🌟", "Whatever today looked like, tomorrow is a fresh page."],
  streak: ["🔥 {n}-day streak! Consistency is your superpower.", "{n} days in a row – semma! Keep the chain going."],
  missed: ["Missed a meal log? No worries – just log the next one 😊", "Life happens. One meal at a time, no guilt."],
};
export function motivation(now: Date, streak: number, mealsToday: number) {
  const h = now.getHours();
  const seed = now.getDate() + now.getHours();
  if (streak >= 3 && h < 12) return MESSAGES.streak[seed % 2].replace("{n}", String(streak));
  if (mealsToday === 0 && h >= 12) return MESSAGES.missed[seed % 2];
  const pool = h < 12 ? MESSAGES.morning : h < 17 ? MESSAGES.afternoon : MESSAGES.evening;
  return pool[seed % pool.length];
}

/** Family weekly challenge, rotating by ISO week. */
export const FAMILY_CHALLENGES = [
  { key: "log", title: "Everyone logs meals on 5 days", emoji: "📝", metric: "days_logged" as const, perMember: 5 },
  { key: "water", title: "Everyone hits water goal on 4 days", emoji: "💧", metric: "water_days" as const, perMember: 4 },
  { key: "move", title: "Together: 150 active minutes each", emoji: "🚶", metric: "active_minutes" as const, perMember: 150 },
  { key: "score", title: "Average daily score of 70+", emoji: "🌟", metric: "avg_score" as const, perMember: 70 },
];
export function familyChallengeForWeek(weekStartDay: string) {
  const n = Math.floor(new Date(weekStartDay + "T00:00:00Z").getTime() / (7 * 86400000));
  return FAMILY_CHALLENGES[n % FAMILY_CHALLENGES.length];
}
