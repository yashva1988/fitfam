"use client";
/**
 * Data access layer. Two interchangeable back-ends:
 *  - SupabaseRepo: production. Postgres + Row Level Security, each user only sees their own rows.
 *  - LocalRepo: demo mode when Supabase env vars are missing. Data stays in this browser.
 */
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityLog, CustomFood, DailySummary, Family, FamilyMemberStat, MealLog, Profile, Reminder, WaterLog, WeightLog,
} from "./types";
import type { DayPlan } from "./planner";

export interface AuthUser { id: string; email: string | null }
export type NewMeal = Omit<MealLog, "id" | "logged_at"> & { logged_at?: string };

export interface Repo {
  mode: "supabase" | "demo";
  getUser(): Promise<AuthUser | null>;
  accessToken(): Promise<string | null>;
  onAuthChange(cb: () => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, name: string): Promise<{ needsConfirmation: boolean }>;
  resetPassword(email: string): Promise<void>;
  signOut(): Promise<void>;

  getProfile(): Promise<Profile | null>;
  updateProfile(patch: Partial<Profile>): Promise<Profile>;

  listMeals(from: string, to: string): Promise<MealLog[]>;
  addMeal(m: NewMeal): Promise<MealLog>;
  deleteMeal(id: string): Promise<void>;

  listWater(from: string, to: string): Promise<WaterLog[]>;
  addWater(day: string, ml: number): Promise<WaterLog>;
  deleteWater(id: string): Promise<void>;

  listWeights(): Promise<WeightLog[]>;
  upsertWeight(day: string, kg: number, note?: string): Promise<WeightLog>;
  deleteWeight(id: string): Promise<void>;

  listActivity(from: string, to: string): Promise<ActivityLog[]>;
  addActivity(a: Omit<ActivityLog, "id" | "logged_at">): Promise<ActivityLog>;
  deleteActivity(id: string): Promise<void>;

  getPlan(day: string): Promise<DayPlan | null>;
  savePlan(day: string, plan: DayPlan): Promise<void>;
  listPlans(from: string, to: string): Promise<DayPlan[]>;

  listSummaries(from: string, to: string): Promise<DailySummary[]>;
  upsertSummary(s: DailySummary): Promise<void>;

  listChallenges(from: string, to: string): Promise<{ day: string; challenge_key: string }[]>;
  setChallenge(day: string, key: string, done: boolean): Promise<void>;

  listBadges(): Promise<{ badge_key: string; earned_at: string }[]>;
  addBadges(keys: string[]): Promise<void>;

  listCustomFoods(): Promise<CustomFood[]>;
  addCustomFood(f: Omit<CustomFood, "id">): Promise<CustomFood>;
  deleteCustomFood(id: string): Promise<void>;

  listReminders(): Promise<Reminder[]>;
  upsertReminder(r: Omit<Reminder, "id"> & { id?: string }): Promise<Reminder>;
  deleteReminder(id: string): Promise<void>;

  savePushSubscription(sub: PushSubscriptionJSON): Promise<void>;

  getFamily(): Promise<Family | null>;
  createFamily(name: string): Promise<string>;
  joinFamily(code: string): Promise<void>;
  leaveFamily(): Promise<void>;
  familyBoard(from: string, to: string): Promise<FamilyMemberStat[]>;

  exportAll(): Promise<Record<string, unknown>>;
  deleteAccount(): Promise<void>;
}

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY_ = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigured = Boolean(URL_ && KEY_);

// ───────────────────────────── Supabase ─────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function num(row: any, keys: string[]): any {
  const r: Record<string, unknown> = { ...row };
  for (const k of keys) if (r[k] !== null && r[k] !== undefined) r[k] = Number(r[k]);
  return r;
}
const EDITABLE_PROFILE_COLUMNS = ["display_name", "sex", "age", "height_cm", "start_weight_kg", "target_weight_kg",
  "activity_level", "diet_type", "medical_conditions", "medications", "allergies", "restrictions", "wake_time", "sleep_time",
  "meal_times", "exercise_prefs", "pace", "calorie_target_override", "water_target_ml", "pantry", "timezone",
  "share_progress", "onboarded"] as const;
const MEAL_NUM = ["kcal", "protein", "carbs", "fat", "fibre", "kcal_low", "kcal_high"];
const PROFILE_NUM = ["height_cm", "start_weight_kg", "target_weight_kg"];

function fixProfile(p: Record<string, unknown>): Profile {
  const r = num(p, PROFILE_NUM) as Profile;
  r.wake_time = String(r.wake_time).slice(0, 5);
  r.sleep_time = String(r.sleep_time).slice(0, 5);
  return r;
}
function fixReminder(r: Record<string, unknown>): Reminder {
  return {
    ...(r as unknown as Reminder),
    time: String(r.time).slice(0, 5),
    end_time: r.end_time ? String(r.end_time).slice(0, 5) : null,
  };
}

class SupabaseRepo implements Repo {
  mode = "supabase" as const;
  sb: SupabaseClient;
  constructor() {
    this.sb = createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  private async uid() {
    const { data } = await this.sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error("Please sign in again.");
    return id;
  }
  private ok<T>(res: { data: T; error: { message: string } | null }): T {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  }
  async getUser() {
    const { data } = await this.sb.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, email: u.email ?? null } : null;
  }
  async accessToken() {
    const { data } = await this.sb.auth.getSession();
    return data.session?.access_token ?? null;
  }
  onAuthChange(cb: () => void) {
    const { data } = this.sb.auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  }
  async signIn(email: string, password: string) {
    const { error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }
  async signUp(email: string, password: string, name: string) {
    const { data, error } = await this.sb.auth.signUp({
      email, password, options: { data: { display_name: name }, emailRedirectTo: `${location.origin}/home` },
    });
    if (error) throw new Error(error.message);
    return { needsConfirmation: !data.session };
  }
  async resetPassword(email: string) {
    const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/profile` });
    if (error) throw new Error(error.message);
  }
  async signOut() { await this.sb.auth.signOut(); }

  async getProfile() {
    const id = await this.uid();
    const d = this.ok(await this.sb.from("profiles").select("*").eq("id", id).maybeSingle());
    return d ? fixProfile(d) : null;
  }
  async updateProfile(patch: Partial<Profile>) {
    const id = await this.uid();
    // Only send columns users may edit (id, family_id, created_at, updated_at are server-controlled
    // and column privileges reject the whole update if any of them is included).
    const safe: Record<string, unknown> = {};
    for (const k of EDITABLE_PROFILE_COLUMNS) if (k in patch) safe[k] = (patch as Record<string, unknown>)[k];
    const d = this.ok(await this.sb.from("profiles").update(safe).eq("id", id).select("*").single());
    return fixProfile(d);
  }

  async listMeals(from: string, to: string) {
    const d = this.ok(await this.sb.from("meal_logs").select("*").gte("day", from).lte("day", to).order("logged_at"));
    return (d ?? []).map((r) => num(r, MEAL_NUM) as MealLog);
  }
  async addMeal(m: NewMeal) {
    return num(this.ok(await this.sb.from("meal_logs").insert(m).select("*").single()), MEAL_NUM) as MealLog;
  }
  async deleteMeal(id: string) { this.ok(await this.sb.from("meal_logs").delete().eq("id", id)); }

  async listWater(from: string, to: string) {
    return this.ok(await this.sb.from("water_logs").select("*").gte("day", from).lte("day", to).order("logged_at")) as WaterLog[];
  }
  async addWater(day: string, ml: number) {
    return this.ok(await this.sb.from("water_logs").insert({ day, amount_ml: ml }).select("*").single()) as WaterLog;
  }
  async deleteWater(id: string) { this.ok(await this.sb.from("water_logs").delete().eq("id", id)); }

  async listWeights() {
    const d = this.ok(await this.sb.from("weight_logs").select("*").order("day"));
    return (d ?? []).map((r) => num(r, ["weight_kg"]) as WeightLog);
  }
  async upsertWeight(day: string, kg: number, note?: string) {
    const user_id = await this.uid();
    const d = this.ok(await this.sb.from("weight_logs").upsert({ user_id, day, weight_kg: kg, note: note ?? null }, { onConflict: "user_id,day" }).select("*").single());
    return num(d, ["weight_kg"]) as WeightLog;
  }
  async deleteWeight(id: string) { this.ok(await this.sb.from("weight_logs").delete().eq("id", id)); }

  async listActivity(from: string, to: string) {
    return this.ok(await this.sb.from("activity_logs").select("*").gte("day", from).lte("day", to).order("logged_at")) as ActivityLog[];
  }
  async addActivity(a: Omit<ActivityLog, "id" | "logged_at">) {
    return this.ok(await this.sb.from("activity_logs").insert(a).select("*").single()) as ActivityLog;
  }
  async deleteActivity(id: string) { this.ok(await this.sb.from("activity_logs").delete().eq("id", id)); }

  async getPlan(day: string) {
    const d = this.ok(await this.sb.from("meal_plans").select("plan").eq("day", day).maybeSingle());
    return (d?.plan as DayPlan) ?? null;
  }
  async savePlan(day: string, plan: DayPlan) {
    const user_id = await this.uid();
    this.ok(await this.sb.from("meal_plans").upsert({ user_id, day, plan }, { onConflict: "user_id,day" }));
  }
  async listPlans(from: string, to: string) {
    const d = this.ok(await this.sb.from("meal_plans").select("plan").gte("day", from).lte("day", to));
    return (d ?? []).map((r) => r.plan as DayPlan);
  }

  async listSummaries(from: string, to: string) {
    return this.ok(await this.sb.from("daily_summaries").select("*").gte("day", from).lte("day", to).order("day")) as DailySummary[];
  }
  async upsertSummary(s: DailySummary) {
    const user_id = await this.uid();
    this.ok(await this.sb.from("daily_summaries").upsert({ ...s, user_id, updated_at: new Date().toISOString() }, { onConflict: "user_id,day" }));
  }

  async listChallenges(from: string, to: string) {
    return this.ok(await this.sb.from("challenge_completions").select("day,challenge_key").gte("day", from).lte("day", to)) as { day: string; challenge_key: string }[];
  }
  async setChallenge(day: string, key: string, done: boolean) {
    const user_id = await this.uid();
    if (done) this.ok(await this.sb.from("challenge_completions").upsert({ user_id, day, challenge_key: key }, { onConflict: "user_id,day,challenge_key", ignoreDuplicates: true }));
    else this.ok(await this.sb.from("challenge_completions").delete().eq("day", day).eq("challenge_key", key));
  }

  async listBadges() {
    return this.ok(await this.sb.from("badges").select("badge_key,earned_at")) as { badge_key: string; earned_at: string }[];
  }
  async addBadges(keys: string[]) {
    if (!keys.length) return;
    const user_id = await this.uid();
    this.ok(await this.sb.from("badges").upsert(keys.map((badge_key) => ({ user_id, badge_key })), { onConflict: "user_id,badge_key", ignoreDuplicates: true }));
  }

  async listCustomFoods() {
    const d = this.ok(await this.sb.from("custom_foods").select("*").order("name"));
    return (d ?? []).map((r) => num(r, ["serving_g", "kcal", "protein", "carbs", "fat", "fibre"]) as CustomFood);
  }
  async addCustomFood(f: Omit<CustomFood, "id">) {
    return num(this.ok(await this.sb.from("custom_foods").insert(f).select("*").single()), ["serving_g", "kcal", "protein", "carbs", "fat", "fibre"]) as CustomFood;
  }
  async deleteCustomFood(id: string) { this.ok(await this.sb.from("custom_foods").delete().eq("id", id)); }

  async listReminders() {
    const d = this.ok(await this.sb.from("reminders").select("*").order("time"));
    return (d ?? []).map(fixReminder);
  }
  async upsertReminder(r: Omit<Reminder, "id"> & { id?: string }) {
    const user_id = await this.uid();
    const row = { ...r, user_id, end_time: r.end_time || null, interval_min: r.interval_min || null };
    const d = r.id
      ? this.ok(await this.sb.from("reminders").update(row).eq("id", r.id).select("*").single())
      : this.ok(await this.sb.from("reminders").insert(row).select("*").single());
    return fixReminder(d);
  }
  async deleteReminder(id: string) { this.ok(await this.sb.from("reminders").delete().eq("id", id)); }

  async savePushSubscription(sub: PushSubscriptionJSON) {
    this.ok(await this.sb.rpc("save_push_subscription", {
      p_endpoint: sub.endpoint, p_p256dh: sub.keys?.p256dh ?? "", p_auth: sub.keys?.auth ?? "", p_ua: navigator.userAgent,
    }));
  }

  async getFamily() {
    const p = await this.getProfile();
    if (!p?.family_id) return null;
    return this.ok(await this.sb.from("families").select("id,name,invite_code").eq("id", p.family_id).maybeSingle()) as Family | null;
  }
  async createFamily(name: string) { return this.ok(await this.sb.rpc("create_family", { p_name: name })) as string; }
  async joinFamily(code: string) { this.ok(await this.sb.rpc("join_family", { p_code: code })); }
  async leaveFamily() { this.ok(await this.sb.rpc("leave_family")); }
  async familyBoard(from: string, to: string) {
    const d = this.ok(await this.sb.rpc("family_board", { p_from: from, p_to: to })) as FamilyMemberStat[] | null;
    return (d ?? []).map((r) => ({ ...r, pct_lost: r.pct_lost === null ? null : Number(r.pct_lost) }));
  }

  async exportAll() {
    const tables = ["profiles", "meal_logs", "water_logs", "weight_logs", "activity_logs", "meal_plans", "daily_summaries",
      "challenge_completions", "badges", "custom_foods", "reminders"];
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), app: "FitFam AI", version: 1 };
    for (const t of tables) out[t] = this.ok(await this.sb.from(t).select("*"));
    return out;
  }
  async deleteAccount() {
    const token = await this.accessToken();
    const res = await fetch("/api/account/delete", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not delete account");
    await this.sb.auth.signOut();
  }
}

// ───────────────────────────── Local demo ─────────────────────────────
type Store = {
  user: AuthUser | null;
  profile: Profile | null;
  meals: MealLog[]; water: WaterLog[]; weights: WeightLog[]; activity: ActivityLog[];
  plans: Record<string, DayPlan>; summaries: DailySummary[]; challenges: { day: string; challenge_key: string }[];
  badges: { badge_key: string; earned_at: string }[]; foods: CustomFood[]; reminders: Reminder[];
  family: Family | null;
};
const LS_KEY = "fitfam-demo:v1";
const uuid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));

export function blankProfile(id: string, name: string): Profile {
  return {
    id, display_name: name, sex: null, age: null, height_cm: null, start_weight_kg: null, target_weight_kg: null,
    activity_level: "sedentary", diet_type: "nonveg", medical_conditions: [], medications: null, allergies: [], restrictions: null,
    wake_time: "06:30", sleep_time: "22:30",
    meal_times: { breakfast: "08:00", mid_morning: "11:00", lunch: "13:30", evening_snack: "17:00", dinner: "20:30" },
    exercise_prefs: [], pace: "steady", calorie_target_override: null, water_target_ml: null, pantry: [], timezone: "Asia/Kolkata",
    family_id: null, share_progress: true, onboarded: false,
  };
}

class LocalRepo implements Repo {
  mode = "demo" as const;
  private listeners = new Set<() => void>();
  private load(): Store {
    const empty: Store = { user: null, profile: null, meals: [], water: [], weights: [], activity: [], plans: {}, summaries: [], challenges: [], badges: [], foods: [], reminders: [], family: null };
    if (typeof localStorage === "undefined") return empty;
    try { return { ...empty, ...JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") }; } catch { return empty; }
  }
  private save(s: Store) { localStorage.setItem(LS_KEY, JSON.stringify(s)); }
  private mut<T>(fn: (s: Store) => T): T { const s = this.load(); const r = fn(s); this.save(s); return r; }
  private inRange = (d: string, a: string, b: string) => d >= a && d <= b;

  async getUser() { return this.load().user; }
  async accessToken() { return "demo"; }
  onAuthChange(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }
  private emit() { this.listeners.forEach((l) => l()); }
  async signIn(email: string) {
    this.mut((s) => {
      s.user = { id: "demo-user", email };
      if (!s.profile) s.profile = blankProfile("demo-user", email.split("@")[0]);
    });
    this.emit();
  }
  async signUp(email: string, _pw: string, name: string) {
    this.mut((s) => { s.user = { id: "demo-user", email }; s.profile = s.profile ?? blankProfile("demo-user", name || email.split("@")[0]); });
    this.emit();
    return { needsConfirmation: false };
  }
  async resetPassword() {}
  async signOut() { this.mut((s) => { s.user = null; }); this.emit(); }

  async getProfile() { return this.load().profile; }
  async updateProfile(patch: Partial<Profile>) {
    return this.mut((s) => { s.profile = { ...(s.profile ?? blankProfile("demo-user", "Friend")), ...patch }; return s.profile; });
  }

  async listMeals(a: string, b: string) { return this.load().meals.filter((m) => this.inRange(m.day, a, b)); }
  async addMeal(m: NewMeal) { return this.mut((s) => { const r = { ...m, id: uuid(), logged_at: m.logged_at ?? new Date().toISOString() } as MealLog; s.meals.push(r); return r; }); }
  async deleteMeal(id: string) { this.mut((s) => { s.meals = s.meals.filter((m) => m.id !== id); }); }

  async listWater(a: string, b: string) { return this.load().water.filter((m) => this.inRange(m.day, a, b)); }
  async addWater(day: string, ml: number) { return this.mut((s) => { const r = { id: uuid(), day, amount_ml: ml, logged_at: new Date().toISOString() }; s.water.push(r); return r; }); }
  async deleteWater(id: string) { this.mut((s) => { s.water = s.water.filter((m) => m.id !== id); }); }

  async listWeights() { return [...this.load().weights].sort((a, b) => a.day.localeCompare(b.day)); }
  async upsertWeight(day: string, kg: number, note?: string) {
    return this.mut((s) => {
      const ex = s.weights.find((w) => w.day === day);
      if (ex) { ex.weight_kg = kg; ex.note = note ?? null; return ex; }
      const r = { id: uuid(), day, weight_kg: kg, note: note ?? null }; s.weights.push(r); return r;
    });
  }
  async deleteWeight(id: string) { this.mut((s) => { s.weights = s.weights.filter((m) => m.id !== id); }); }

  async listActivity(a: string, b: string) { return this.load().activity.filter((m) => this.inRange(m.day, a, b)); }
  async addActivity(a: Omit<ActivityLog, "id" | "logged_at">) { return this.mut((s) => { const r = { ...a, id: uuid(), logged_at: new Date().toISOString() }; s.activity.push(r); return r; }); }
  async deleteActivity(id: string) { this.mut((s) => { s.activity = s.activity.filter((m) => m.id !== id); }); }

  async getPlan(day: string) { return this.load().plans[day] ?? null; }
  async savePlan(day: string, plan: DayPlan) { this.mut((s) => { s.plans[day] = plan; }); }
  async listPlans(a: string, b: string) { return Object.entries(this.load().plans).filter(([d]) => this.inRange(d, a, b)).map(([, p]) => p); }

  async listSummaries(a: string, b: string) { return this.load().summaries.filter((m) => this.inRange(m.day, a, b)).sort((x, y) => x.day.localeCompare(y.day)); }
  async upsertSummary(sum: DailySummary) { this.mut((s) => { s.summaries = [...s.summaries.filter((x) => x.day !== sum.day), sum]; }); }

  async listChallenges(a: string, b: string) { return this.load().challenges.filter((m) => this.inRange(m.day, a, b)); }
  async setChallenge(day: string, key: string, done: boolean) {
    this.mut((s) => {
      s.challenges = s.challenges.filter((c) => !(c.day === day && c.challenge_key === key));
      if (done) s.challenges.push({ day, challenge_key: key });
    });
  }

  async listBadges() { return this.load().badges; }
  async addBadges(keys: string[]) {
    this.mut((s) => { for (const k of keys) if (!s.badges.some((b) => b.badge_key === k)) s.badges.push({ badge_key: k, earned_at: new Date().toISOString() }); });
  }

  async listCustomFoods() { return this.load().foods; }
  async addCustomFood(f: Omit<CustomFood, "id">) { return this.mut((s) => { const r = { ...f, id: uuid() }; s.foods.push(r); return r; }); }
  async deleteCustomFood(id: string) { this.mut((s) => { s.foods = s.foods.filter((m) => m.id !== id); }); }

  async listReminders() { return [...this.load().reminders].sort((a, b) => a.time.localeCompare(b.time)); }
  async upsertReminder(r: Omit<Reminder, "id"> & { id?: string }) {
    return this.mut((s) => {
      const row = { ...r, id: r.id ?? uuid() } as Reminder;
      s.reminders = [...s.reminders.filter((x) => x.id !== row.id), row];
      return row;
    });
  }
  async deleteReminder(id: string) { this.mut((s) => { s.reminders = s.reminders.filter((m) => m.id !== id); }); }

  async savePushSubscription() { /* push needs the server; demo uses in-app reminders */ }

  async getFamily() { return this.load().family; }
  async createFamily(name: string) {
    return this.mut((s) => { const code = Math.random().toString(36).slice(2, 8).toUpperCase(); s.family = { id: uuid(), name, invite_code: code }; return code; });
  }
  async joinFamily() { throw new Error("Family sharing needs the cloud (Supabase) setup – demo mode is single-device."); }
  async leaveFamily() { this.mut((s) => { s.family = null; }); }
  async familyBoard(a: string, b: string) {
    const s = this.load();
    if (!s.family || !s.profile) return [];
    const sums = s.summaries.filter((x) => this.inRange(x.day, a, b));
    const latest = [...s.weights].sort((x, y) => x.day.localeCompare(y.day)).at(-1);
    const start = s.profile.start_weight_kg;
    return [{
      user_id: "demo-user", display_name: s.profile.display_name, is_me: true,
      days_logged: sums.filter((x) => x.meals_logged > 0).length,
      avg_score: sums.length ? Math.round(sums.reduce((t, x) => t + x.score, 0) / sums.length) : 0,
      water_days: sums.filter((x) => x.water_met).length,
      active_minutes: sums.reduce((t, x) => t + x.activity_min, 0),
      pct_lost: latest && start ? Math.round(((start - latest.weight_kg) / start) * 1000) / 10 : null,
    }];
  }

  async exportAll() { return { exported_at: new Date().toISOString(), app: "FitFam AI (demo)", version: 1, ...this.load() }; }
  async deleteAccount() { localStorage.removeItem(LS_KEY); this.emit(); }
}

let _repo: Repo | null = null;
export function getRepo(): Repo {
  if (!_repo) _repo = supabaseConfigured ? new SupabaseRepo() : new LocalRepo();
  return _repo;
}
