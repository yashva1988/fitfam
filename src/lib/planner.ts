import { FOOD_BY_ID, Food, nutritionFor, portionLabel, Diet } from "./foods";
import type { DietType, MealLog, MealType, Profile } from "./types";
import { MEAL_LABEL } from "./types";
import type { Targets } from "./nutrition";

/**
 * South Indian meal planner.
 * Plans are built from traditional meal "templates" (e.g. idli + sambar + chutney), then the
 * carbohydrate base of each template is scaled in practical household steps (whole idlis,
 * ¼ cups of rice) to hit each meal's calorie budget. Protein, fibre, allergies, diet type,
 * available ingredients, recent meals and medical conditions all influence selection.
 */

type Slot = "breakfast" | "lunch" | "dinner" | "snack";
/** [foodId, base qty, scalable] */
type TItem = [string, number, boolean?];

export interface Template {
  id: string;
  slot: Slot;
  name: string;
  items: TItem[];
  needs?: string[];          // pantry keys
  tags?: ("diabetes" | "protein" | "light")[];
}

export const PANTRY = [
  { key: "ragi", label: "Ragi flour" },
  { key: "millet", label: "Millets" },
  { key: "moong", label: "Green gram / moong" },
  { key: "oats", label: "Oats" },
  { key: "wheat", label: "Wheat atta / rava" },
  { key: "chickpea", label: "Channa / chickpea" },
  { key: "eggs", label: "Eggs" },
  { key: "chicken", label: "Chicken" },
  { key: "fish", label: "Fish" },
  { key: "paneer", label: "Paneer" },
  { key: "soya", label: "Soya chunks" },
  { key: "greens", label: "Keerai / greens" },
  { key: "curd", label: "Curd / buttermilk" },
  { key: "fruit", label: "Fresh fruit" },
  { key: "nuts", label: "Nuts" },
] as const;

export const TEMPLATES: Template[] = [
  // ── Breakfast ──
  { id: "b_idli_sambar", slot: "breakfast", name: "Idli, sambar & coconut chutney", items: [["idli", 3, true], ["sambar", 1], ["coconut_chutney", 1]] },
  { id: "b_idli_egg", slot: "breakfast", name: "Idli, sambar & boiled eggs", items: [["idli", 3, true], ["sambar", 1], ["egg", 2]], needs: ["eggs"], tags: ["protein"] },
  { id: "b_ragi_dosa", slot: "breakfast", name: "Ragi dosa, sambar & tomato chutney", items: [["ragi_dosa", 2, true], ["sambar", 1], ["tomato_chutney", 1]], needs: ["ragi"], tags: ["diabetes"] },
  { id: "b_pesarattu", slot: "breakfast", name: "Pesarattu with mint chutney", items: [["pesarattu", 2, true], ["mint_chutney", 1], ["buttermilk", 1]], needs: ["moong"], tags: ["protein", "diabetes"] },
  { id: "b_adai", slot: "breakfast", name: "Adai with tomato chutney", items: [["adai", 2, true], ["tomato_chutney", 1]], tags: ["protein", "diabetes"] },
  { id: "b_uthappam", slot: "breakfast", name: "Vegetable uthappam & sambar", items: [["uthappam", 1.5, true], ["sambar", 1], ["mint_chutney", 1]] },
  { id: "b_upma_egg", slot: "breakfast", name: "Vegetable upma & boiled egg", items: [["upma", 1, true], ["tomato_chutney", 1], ["egg", 1]], needs: ["wheat", "eggs"] },
  { id: "b_upma", slot: "breakfast", name: "Vegetable upma & sprouts", items: [["upma", 1, true], ["sprouts_salad", 0.5]], needs: ["wheat"] },
  { id: "b_millet_pongal", slot: "breakfast", name: "Millet pongal & sambar", items: [["millet_pongal", 1, true], ["sambar", 1]], needs: ["millet"], tags: ["diabetes"] },
  { id: "b_egg_dosa", slot: "breakfast", name: "Egg dosa & sambar", items: [["egg_dosa", 2, true], ["sambar", 1]], needs: ["eggs"], tags: ["protein"] },
  { id: "b_oats_idli", slot: "breakfast", name: "Oats idli, sambar & mint chutney", items: [["oats_idli", 4, true], ["sambar", 1], ["mint_chutney", 1]], needs: ["oats"], tags: ["diabetes"] },
  { id: "b_dosa_eggwhite", slot: "breakfast", name: "Dosa, sambar & egg whites", items: [["dosa", 2, true], ["sambar", 1], ["egg_white", 2]], needs: ["eggs"], tags: ["protein"] },
  { id: "b_wheat_upma", slot: "breakfast", name: "Broken wheat upma & curd", items: [["wheat_upma", 1, true], ["curd", 1]], needs: ["wheat"], tags: ["diabetes"] },
  { id: "b_ragi_puttu", slot: "breakfast", name: "Ragi puttu & channa curry", items: [["ragi_puttu", 1, true], ["channa_curry", 0.5]], needs: ["ragi", "chickpea"], tags: ["diabetes", "protein"] },
  { id: "b_idiyappam", slot: "breakfast", name: "Idiyappam & egg curry", items: [["idiyappam", 4, true], ["egg_curry", 0.5]], needs: ["eggs"] },
  { id: "b_omelette_chapati", slot: "breakfast", name: "Chapati & onion omelette", items: [["chapati", 2, true], ["omelette", 2]], needs: ["wheat", "eggs"], tags: ["protein"] },

  // ── Lunch ──
  { id: "l_rice_sambar_full", slot: "lunch", name: "Rice, sambar, poriyal, keerai & curd", items: [["rice", 1, true], ["sambar", 1], ["beans_poriyal", 1], ["keerai", 1], ["curd", 1]], needs: ["greens", "curd"] },
  { id: "l_millet_sambar", slot: "lunch", name: "Millet rice, sambar, cabbage poriyal & buttermilk", items: [["millet_rice", 1.25, true], ["sambar", 1], ["cabbage_poriyal", 1], ["buttermilk", 1]], needs: ["millet"], tags: ["diabetes"] },
  { id: "l_chicken", slot: "lunch", name: "Rice, chicken curry, rasam & beans poriyal", items: [["rice", 1, true], ["chicken_curry", 1], ["rasam", 1], ["beans_poriyal", 1]], needs: ["chicken"], tags: ["protein"] },
  { id: "l_fish", slot: "lunch", name: "Rice, meen kuzhambu, keerai & rasam", items: [["rice", 1, true], ["fish_curry", 1], ["keerai", 1], ["rasam", 1]], needs: ["fish", "greens"], tags: ["protein"] },
  { id: "l_brown_dal", slot: "lunch", name: "Brown rice, paruppu, kootu & curd", items: [["brown_rice", 1, true], ["paruppu", 1], ["kootu", 1], ["curd", 1]], needs: ["curd"], tags: ["diabetes", "protein"] },
  { id: "l_egg_curry", slot: "lunch", name: "Rice, egg curry, poriyal & rasam", items: [["rice", 1, true], ["egg_curry", 1], ["carrot_beans_poriyal", 1], ["rasam", 1]], needs: ["eggs"], tags: ["protein"] },
  { id: "l_chapati_channa", slot: "lunch", name: "Chapati, channa kuzhambu, poriyal & raita", items: [["chapati", 2, true], ["channa_curry", 1], ["carrot_beans_poriyal", 1], ["raita", 1]], needs: ["wheat", "chickpea"], tags: ["protein", "diabetes"] },
  { id: "l_millet_chicken", slot: "lunch", name: "Millet rice, grilled chicken, keerai & rasam", items: [["millet_rice", 1, true], ["grilled_chicken", 1], ["keerai", 1], ["rasam", 1]], needs: ["millet", "chicken", "greens"], tags: ["protein", "diabetes"] },
  { id: "l_mor_kuzhambu", slot: "lunch", name: "Rice, mor kuzhambu, paruppu & beans poriyal", items: [["rice", 1, true], ["mor_kuzhambu", 1], ["paruppu", 1], ["beans_poriyal", 1]], needs: ["curd"] },
  { id: "l_sambar_rice", slot: "lunch", name: "Sambar rice, cabbage poriyal & curd", items: [["sambar_rice", 1, true], ["cabbage_poriyal", 1], ["curd", 1]], needs: ["curd"] },
  { id: "l_soya", slot: "lunch", name: "Rice, soya chunks curry, keerai & buttermilk", items: [["rice", 1, true], ["soya_curry", 1], ["keerai", 1], ["buttermilk", 1]], needs: ["soya", "greens"], tags: ["protein"] },
  { id: "l_avial", slot: "lunch", name: "Rice, sambar, avial & rasam", items: [["parboiled_rice", 1, true], ["sambar", 1], ["avial", 0.5], ["rasam", 1]] },
  { id: "l_fish_millet", slot: "lunch", name: "Barnyard millet, meen kuzhambu & cucumber salad", items: [["barnyard_rice", 1.25, true], ["fish_curry", 1], ["cucumber_salad", 1]], needs: ["millet", "fish"], tags: ["protein", "diabetes"] },

  // ── Dinner ──
  { id: "d_idli", slot: "dinner", name: "Idli, sambar & mint chutney", items: [["idli", 3, true], ["sambar", 1], ["mint_chutney", 1]] },
  { id: "d_chapati_kootu", slot: "dinner", name: "Chapati, kootu & curd", items: [["chapati", 2, true], ["kootu", 1], ["curd", 1]], needs: ["wheat"], tags: ["diabetes"] },
  { id: "d_chapati_chicken", slot: "dinner", name: "Chapati, pepper chicken & salad", items: [["chapati", 2, true], ["chicken_fry", 1], ["cucumber_salad", 1]], needs: ["wheat", "chicken"], tags: ["protein"] },
  { id: "d_ragi_dosa_egg", slot: "dinner", name: "Ragi dosa & egg bhurji", items: [["ragi_dosa", 2, true], ["egg_bhurji", 1], ["tomato_chutney", 1]], needs: ["ragi", "eggs"], tags: ["protein", "diabetes"] },
  { id: "d_soup_chicken", slot: "dinner", name: "Veg soup, grilled chicken & phulka", items: [["veg_soup", 1], ["grilled_chicken", 1], ["phulka", 2, true]], needs: ["chicken", "wheat"], tags: ["protein", "light"] },
  { id: "d_pesarattu", slot: "dinner", name: "Pesarattu & tomato chutney", items: [["pesarattu", 2, true], ["tomato_chutney", 1]], needs: ["moong"], tags: ["protein", "diabetes"] },
  { id: "d_millet_upma", slot: "dinner", name: "Millet upma & veg soup", items: [["millet_upma", 1, true], ["veg_soup", 1]], needs: ["millet"], tags: ["diabetes", "light"] },
  { id: "d_dosa_eggwhite", slot: "dinner", name: "Dosa, sambar & egg whites", items: [["dosa", 2, true], ["sambar", 1], ["egg_white", 2]], needs: ["eggs"], tags: ["protein"] },
  { id: "d_paneer", slot: "dinner", name: "Phulka, paneer bhurji & cucumber", items: [["phulka", 2, true], ["paneer_bhurji", 1], ["cucumber_salad", 1]], needs: ["wheat", "paneer"], tags: ["protein"] },
  { id: "d_ragi_roti", slot: "dinner", name: "Ragi roti, sprouts salad & raita", items: [["ragi_roti", 2, true], ["sprouts_salad", 1], ["raita", 1]], needs: ["ragi", "moong"], tags: ["diabetes", "protein"] },
  { id: "d_fish_soup", slot: "dinner", name: "Grilled fish, veg soup & phulka", items: [["grilled_fish", 1], ["veg_soup", 1], ["phulka", 2, true]], needs: ["fish", "wheat"], tags: ["protein", "light"] },
  { id: "d_adai_avial", slot: "dinner", name: "Adai & vegetable stew", items: [["adai", 1.5, true], ["veg_stew", 0.5]], tags: ["protein"] },
  { id: "d_chicken_soup_idli", slot: "dinner", name: "Idli & chicken clear soup", items: [["idli", 3, true], ["chicken_soup", 1], ["mint_chutney", 1]], needs: ["chicken"], tags: ["protein", "light"] },

  // ── Snacks ──
  { id: "s_chana_sundal", slot: "snack", name: "Chickpea sundal", items: [["chana_sundal", 1, true]], needs: ["chickpea"], tags: ["protein"] },
  { id: "s_green_gram", slot: "snack", name: "Green gram sundal & buttermilk", items: [["green_gram_sundal", 1, true], ["buttermilk", 1]], needs: ["moong"], tags: ["protein", "diabetes"] },
  { id: "s_eggs", slot: "snack", name: "Boiled eggs with pepper", items: [["egg", 2, true]], needs: ["eggs"], tags: ["protein", "diabetes"] },
  { id: "s_guava_almond", slot: "snack", name: "Guava & almonds", items: [["guava", 1, true], ["almonds", 0.5]], needs: ["fruit", "nuts"], tags: ["diabetes"] },
  { id: "s_buttermilk_chana", slot: "snack", name: "Buttermilk & roasted gram", items: [["buttermilk", 1], ["roasted_chana", 0.5, true]], needs: ["curd"], tags: ["protein", "diabetes"] },
  { id: "s_apple_almond", slot: "snack", name: "Apple & almonds", items: [["apple", 1, true], ["almonds", 0.5]], needs: ["fruit", "nuts"] },
  { id: "s_papaya", slot: "snack", name: "Papaya bowl", items: [["papaya", 1.5, true]], needs: ["fruit"], tags: ["light"] },
  { id: "s_sprouts", slot: "snack", name: "Sprouts chaat", items: [["sprouts_salad", 1, true]], needs: ["moong"], tags: ["protein", "diabetes"] },
  { id: "s_ragi_koozh", slot: "snack", name: "Ragi koozh", items: [["ragi_koozh", 1, true]], needs: ["ragi", "curd"], tags: ["diabetes"] },
  { id: "s_soup_egg", slot: "snack", name: "Veg soup & egg whites", items: [["veg_soup", 1], ["egg_white", 2, true]], needs: ["eggs"], tags: ["protein", "light"] },
  { id: "s_coffee_chana", slot: "snack", name: "Filter coffee & roasted gram", items: [["filter_coffee", 1], ["roasted_chana", 0.5, true]] },
  { id: "s_black_chana", slot: "snack", name: "Black channa sundal", items: [["black_chana_sundal", 1, true]], needs: ["chickpea"], tags: ["protein", "diabetes"] },
  { id: "s_banana_curd", slot: "snack", name: "Small banana & curd", items: [["banana_small", 1, true], ["curd", 1]], needs: ["fruit", "curd"] },
  { id: "s_orange_walnut", slot: "snack", name: "Mosambi & walnuts", items: [["orange", 1, true], ["walnuts", 1]], needs: ["fruit", "nuts"], tags: ["diabetes"] },
];

export const SLOT_OF: Record<MealType, Slot> = {
  breakfast: "breakfast", mid_morning: "snack", lunch: "lunch", evening_snack: "snack", dinner: "dinner",
};
export const MEAL_SHARE: Record<MealType, number> = {
  breakfast: 0.25, mid_morning: 0.1, lunch: 0.3, evening_snack: 0.1, dinner: 0.25,
};

const DIET_RANK: Record<Diet, number> = { veg: 0, egg: 1, nonveg: 2 };
const ALLOWED_RANK: Record<DietType, number> = { veg: 0, egg: 1, nonveg: 2 };

export function templateDiet(t: Template): Diet {
  let r = 0;
  for (const [id] of t.items) r = Math.max(r, DIET_RANK[FOOD_BY_ID[id].diet]);
  return (["veg", "egg", "nonveg"] as Diet[])[r];
}
export function templateAllergens(t: Template): string[] {
  return [...new Set(t.items.flatMap(([id]) => FOOD_BY_ID[id].allergens))];
}

export interface PlannedItem {
  food_id: string; name: string; emoji: string; qty: number; portion: string; grams: number;
  kcal: number; protein: number; carbs: number; fat: number; fibre: number;
}
export interface Totals { kcal: number; protein: number; carbs: number; fat: number; fibre: number }
export interface PlannedOption { template_id: string; title: string; items: PlannedItem[]; totals: Totals }
export interface PlannedMeal extends PlannedOption {
  meal_type: MealType; label: string; time: string; budget: number; alternatives: PlannedOption[];
}
export interface DayPlan {
  day: string; calories: number; protein: number; fibre: number; meals: PlannedMeal[]; totals: Totals;
  notes: string[]; generated_at: string;
}

export function sumTotals(items: { kcal: number; protein: number; carbs: number; fat: number; fibre: number }[]): Totals {
  const t = items.reduce(
    (a, i) => ({ kcal: a.kcal + i.kcal, protein: a.protein + i.protein, carbs: a.carbs + i.carbs, fat: a.fat + i.fat, fibre: a.fibre + i.fibre }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
  );
  const r = (n: number) => Math.round(n * 10) / 10;
  return { kcal: Math.round(t.kcal), protein: r(t.protein), carbs: r(t.carbs), fat: r(t.fat), fibre: r(t.fibre) };
}

export function makeItem(food: Food, qty: number): PlannedItem {
  const n = nutritionFor(food, qty);
  return {
    food_id: food.id, name: food.name, emoji: food.emoji, qty, portion: portionLabel(food, qty), grams: n.grams,
    kcal: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat, fibre: n.fibre,
  };
}

function roundTo(q: number, step: number) {
  return Math.max(step, Math.round(q / step) * step);
}

/** Scale a template's carbohydrate base so the meal lands near `budget` kcal. */
export function scaleTemplate(t: Template, budget: number): PlannedOption {
  let fixed = 0, scal = 0;
  for (const [id, q, s] of t.items) {
    const k = FOOD_BY_ID[id].kcal * q;
    if (s) scal += k; else fixed += k;
  }
  const factor = scal > 0 ? Math.min(2.2, Math.max(0.5, (budget - fixed) / scal)) : 1;
  const items = t.items.map(([id, q, s]) => {
    const food = FOOD_BY_ID[id];
    const qty = s ? roundTo(q * factor, food.step) : q;
    return makeItem(food, qty);
  });
  return { template_id: t.id, title: t.name, items, totals: sumTotals(items) };
}

// ── deterministic randomness so a day's plan is stable but varies day to day ──
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PlanContext {
  diet: DietType;
  allergies: string[];
  conditions: string[];
  pantry: string[];
  avoidTemplateIds?: string[];   // used recently in plans
  recentFoodIds?: string[];      // eaten in the last 2 days
  todayFoodIds?: string[];       // eaten today (for suggestions)
}

export function eligible(t: Template, ctx: PlanContext) {
  if (DIET_RANK[templateDiet(t)] > ALLOWED_RANK[ctx.diet]) return false;
  const al = templateAllergens(t);
  if (al.some((a) => ctx.allergies.includes(a))) return false;
  return true;
}

function scoreOption(t: Template, opt: PlannedOption, budget: number, proteinWanted: number, ctx: PlanContext, rand: () => number) {
  let s = 0;
  s -= Math.abs(opt.totals.kcal - budget) / Math.max(budget, 1) * 40;          // calorie fit
  if (proteinWanted > 0) s -= Math.max(0, proteinWanted - opt.totals.protein) * 0.8; // protein shortfall
  s += Math.min(opt.totals.fibre, 12) * 0.4;                                       // fibre
  if (ctx.pantry.length && t.needs?.some((n) => !ctx.pantry.includes(n))) s -= 12; // missing ingredient
  if (ctx.avoidTemplateIds?.includes(t.id)) s -= 10;                               // variety vs recent plans
  const main = t.items[0][0];
  if (ctx.recentFoodIds?.includes(main)) s -= 4;
  if (ctx.todayFoodIds?.includes(main)) s -= 15;
  if (ctx.conditions.includes("diabetes")) s += t.tags?.includes("diabetes") ? 6 : -3;
  if (ctx.conditions.includes("kidney") && t.tags?.includes("protein")) s -= 4;
  s += rand() * 9;                                                                  // daily variety
  return s;
}

export function rankOptions(slot: Slot, budget: number, proteinWanted: number, ctx: PlanContext, rand: () => number) {
  return TEMPLATES.filter((t) => t.slot === slot && eligible(t, ctx))
    .map((t) => {
      const opt = scaleTemplate(t, budget);
      return { opt, score: scoreOption(t, opt, budget, proteinWanted, ctx, rand) };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.opt);
}

const PROTEIN_BOOST: Record<DietType, string[]> = {
  veg: ["sprouts_salad", "curd", "roasted_chana"],
  egg: ["egg_white", "sprouts_salad", "curd"],
  nonveg: ["egg_white", "grilled_chicken", "sprouts_salad"],
};

export function generateDayPlan(args: {
  day: string; userKey: string; targets: Targets; profile: Pick<Profile, "diet_type" | "allergies" | "medical_conditions" | "pantry" | "meal_times">;
  avoidTemplateIds?: string[]; recentFoodIds?: string[];
}): DayPlan {
  const { targets, profile } = args;
  const ctx: PlanContext = {
    diet: profile.diet_type, allergies: profile.allergies, conditions: profile.medical_conditions,
    pantry: profile.pantry, avoidTemplateIds: args.avoidTemplateIds, recentFoodIds: args.recentFoodIds,
  };
  const rand = rng(hash(args.userKey + args.day));
  const used = new Set<string>();
  const usedMains = new Set<string>(); // don't serve the same main dish twice in a day
  const meals: PlannedMeal[] = [];
  for (const mt of ["breakfast", "mid_morning", "lunch", "evening_snack", "dinner"] as MealType[]) {
    const budget = Math.round(targets.calories * MEAL_SHARE[mt]);
    const proteinWanted = targets.protein * MEAL_SHARE[mt];
    const all = rankOptions(SLOT_OF[mt], budget, proteinWanted, ctx, rand).filter((o) => !used.has(o.template_id));
    const fresh = all.filter((o) => !usedMains.has(o.items[0].food_id));
    const ranked = fresh.length >= 3 ? fresh : all;
    const [primary, ...rest] = ranked;
    if (!primary) continue;
    used.add(primary.template_id);
    usedMains.add(primary.items[0].food_id);
    meals.push({
      ...primary, meal_type: mt, label: MEAL_LABEL[mt], time: profile.meal_times?.[mt] ?? "", budget,
      alternatives: rest.slice(0, 2),
    });
  }

  // Protein top-up if the day still falls short (skipped for kidney disease).
  let totals = sumTotals(meals.map((m) => m.totals));
  const notes: string[] = [];
  if (totals.protein < targets.protein * 0.85 && !profile.medical_conditions.includes("kidney")) {
    const boostId = PROTEIN_BOOST[profile.diet_type].find((id) => !FOOD_BY_ID[id].allergens.some((a) => profile.allergies.includes(a)));
    const target = meals.find((m) => m.meal_type === "lunch") ?? meals[0];
    if (boostId && target) {
      const food = FOOD_BY_ID[boostId];
      const qty = boostId === "egg_white" ? 2 : boostId === "grilled_chicken" ? 0.5 : 1;
      target.items.push(makeItem(food, qty));
      target.totals = sumTotals(target.items);
      notes.push(`Added ${portionLabel(food, qty)} ${food.name.toLowerCase()} to lunch for protein.`);
      totals = sumTotals(meals.map((m) => m.totals));
    }
  }
  if (profile.medical_conditions.includes("diabetes")) notes.push("Diabetes-friendly picks: millets, dal and vegetables first; eat the rice/idli portion shown, not more.");
  if (profile.medical_conditions.includes("hypertension")) notes.push("Low-salt tip: skip pickle, appalam and extra podi.");
  notes.push("Cook with about 3–4 tsp oil per person per day in total. Portions are estimates – adjust to hunger.");

  return {
    day: args.day, calories: targets.calories, protein: targets.protein, fibre: targets.fibre, meals, totals, notes,
    generated_at: new Date().toISOString(),
  };
}

/** Replace a planned meal with one of its alternatives (keeps the old one as an alternative). */
export function swapMeal(plan: DayPlan, mealType: MealType, altIndex: number): DayPlan {
  const meals = plan.meals.map((m) => {
    if (m.meal_type !== mealType) return m;
    const alt = m.alternatives[altIndex];
    if (!alt) return m;
    const current: PlannedOption = { template_id: m.template_id, title: m.title, items: m.items, totals: m.totals };
    const alternatives = m.alternatives.map((a, i) => (i === altIndex ? current : a));
    return { ...m, ...alt, alternatives };
  });
  return { ...plan, meals, totals: sumTotals(meals.map((m) => m.totals)) };
}

// ── "What can I eat?" ──
export interface Suggestion {
  meal_type: MealType;
  remainingKcal: number;
  remainingProtein: number;
  budget: number;
  message: string;
  options: PlannedOption[];
  light: boolean;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Choose the meal slot that best fits the current time and what's already been logged. */
export function currentMealType(now: Date, mealTimes: Record<MealType, string>, loggedTypes: MealType[]): MealType {
  const mins = now.getHours() * 60 + now.getMinutes();
  const order: MealType[] = ["breakfast", "mid_morning", "lunch", "evening_snack", "dinner"];
  let best: MealType = "evening_snack";
  let bestDist = Infinity;
  for (const mt of order) {
    const t = toMinutes(mealTimes[mt] ?? "12:00");
    const d = Math.abs(mins - t);
    if (d < bestDist && !(loggedTypes.includes(mt) && mt !== "mid_morning" && mt !== "evening_snack")) {
      best = mt; bestDist = d;
    }
  }
  return best;
}

export function suggestFood(args: {
  now: Date; targets: Targets; profile: Pick<Profile, "diet_type" | "allergies" | "medical_conditions" | "pantry" | "meal_times">;
  todayMeals: MealLog[]; recentFoodIds?: string[]; seed?: string;
}): Suggestion {
  const { targets, profile, todayMeals } = args;
  const eaten = sumTotals(todayMeals.map((m) => ({ kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, fibre: m.fibre })));
  const remainingKcal = Math.round(targets.calories - eaten.kcal);
  const remainingProtein = Math.round(targets.protein - eaten.protein);
  const meal_type = currentMealType(args.now, profile.meal_times, todayMeals.map((m) => m.meal_type));
  const slotBudget = Math.round(targets.calories * MEAL_SHARE[meal_type]);
  const ctx: PlanContext = {
    diet: profile.diet_type, allergies: profile.allergies, conditions: profile.medical_conditions, pantry: profile.pantry,
    recentFoodIds: args.recentFoodIds,
    todayFoodIds: todayMeals.flatMap((m) => m.items.map((i) => i.food_id ?? "")).filter(Boolean),
  };
  const rand = rng(hash(args.now.toISOString().slice(0, 13) + (args.seed ?? "")));

  if (remainingKcal < 150) {
    const light = ["buttermilk", "cucumber", "veg_soup", "black_coffee", "murungai_soup"]
      .map((id) => FOOD_BY_ID[id])
      .filter((f) => !f.allergens.some((a) => profile.allergies.includes(a)))
      .map((f) => {
        const it = makeItem(f, 1);
        return { template_id: `light_${f.id}`, title: f.name, items: [it], totals: sumTotals([it]) };
      });
    return {
      meal_type, remainingKcal, remainingProtein, budget: Math.max(0, remainingKcal), light: true, options: light,
      message: remainingKcal < 0
        ? "You've reached today's target – that's completely okay. If you're still hungry, these light options are kind to your body."
        : "You're almost at today's target. If you're hungry, pick something light and satisfying.",
    };
  }

  const budget = Math.min(remainingKcal, Math.round(slotBudget * 1.2));
  const slot = budget < 260 ? "snack" : SLOT_OF[meal_type];
  const proteinFocus = remainingProtein > 0 && remainingProtein / Math.max(remainingKcal, 1) > 0.05;
  const proteinWanted = proteinFocus ? Math.min(remainingProtein, 35) : 0;
  const options = rankOptions(slot, budget, proteinWanted, ctx, rand).slice(0, 4);
  const msg = proteinFocus
    ? `You have about ${remainingKcal} kcal left today and could use ~${remainingProtein} g more protein. These ${MEAL_LABEL[meal_type].toLowerCase()} ideas fit nicely.`
    : `You have about ${remainingKcal} kcal left today. Here are ${MEAL_LABEL[meal_type].toLowerCase()} ideas that fit.`;
  return { meal_type, remainingKcal, remainingProtein, budget, message: msg, options, light: false };
}
