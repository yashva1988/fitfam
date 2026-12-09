"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getRepo, NewMeal, Repo, AuthUser } from "@/lib/repo";
import type { ActivityLog, DailySummary, MealLog, Profile, Reminder, WaterLog, WeightLog } from "@/lib/types";
import { targetsForProfile, Targets } from "@/lib/nutrition";
import { addDays, dayStr } from "@/lib/dates";
import { BADGES, challengesForDay, dailyScore, DayContext, evaluateBadges } from "@/lib/gamification";
import { registerSW } from "@/lib/push";

export interface Toast { id: number; text: string; emoji?: string; tone?: "good" | "info" | "warn" }

interface Ctx {
  repo: Repo;
  ready: boolean;
  user: AuthUser | null;
  profile: Profile | null;
  targets: Targets | null;
  today: string;
  meals: MealLog[];        // today
  recentMeals: MealLog[];  // last 3 days incl. today
  water: WaterLog[];       // today
  activity: ActivityLog[]; // last 7 days
  weights: WeightLog[];
  reminders: Reminder[];
  summaries: DailySummary[]; // last 90 days
  challengesDone: string[];  // today
  badges: { badge_key: string; earned_at: string }[];
  currentWeight: number | null;
  totals: { kcal: number; protein: number; carbs: number; fat: number; fibre: number; water: number; activityMin: number; activityKcal: number };
  score: ReturnType<typeof dailyScore>;
  dayContext: DayContext | null;
  status: { ai: boolean; push: boolean; cloud: boolean };
  toasts: Toast[];
  toast(t: Omit<Toast, "id">): void;
  refresh(): Promise<void>;
  setProfile(p: Profile): void;
  addMeal(m: Omit<NewMeal, "day"> & { day?: string }): Promise<void>;
  deleteMeal(id: string): Promise<void>;
  addWater(ml: number): Promise<void>;
  deleteWater(id: string): Promise<void>;
  addActivity(a: Omit<ActivityLog, "id" | "logged_at" | "day">): Promise<void>;
  deleteActivity(id: string): Promise<void>;
  saveWeight(day: string, kg: number): Promise<void>;
  deleteWeight(id: string): Promise<void>;
  toggleChallenge(key: string, done: boolean): Promise<void>;
  setReminders(r: Reminder[]): void;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

const sum = <T,>(arr: T[], f: (x: T) => number) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const repo = useMemo(() => getRepo(), []);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [today, setToday] = useState(dayStr());
  const [recentMeals, setRecentMeals] = useState<MealLog[]>([]);
  const [water, setWater] = useState<WaterLog[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [challengesDone, setChallengesDone] = useState<string[]>([]);
  const [badges, setBadges] = useState<{ badge_key: string; earned_at: string }[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [status, setStatus] = useState({ ai: false, push: false, cloud: false });

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((x) => [...x, { ...t, id }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 3800);
  }, []);

  const refresh = useCallback(async () => {
    const u = await repo.getUser();
    setUser(u);
    if (!u) { setProfile(null); setReady(true); return; }
    const t = dayStr();
    setToday(t);
    try {
      const [p, m, w, a, wt, r, s, c, b] = await Promise.all([
        repo.getProfile(), repo.listMeals(addDays(t, -2), t), repo.listWater(t, t), repo.listActivity(addDays(t, -6), t),
        repo.listWeights(), repo.listReminders(), repo.listSummaries(addDays(t, -90), t), repo.listChallenges(t, t), repo.listBadges(),
      ]);
      setProfile(p); setRecentMeals(m); setWater(w); setActivity(a); setWeights(wt); setReminders(r); setSummaries(s);
      setChallengesDone(c.map((x) => x.challenge_key)); setBadges(b);
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Could not load your data", tone: "warn", emoji: "⚠️" });
    }
    setReady(true);
  }, [repo, toast]);

  useEffect(() => {
    registerSW();
    refresh();
    fetch("/api/status").then((r) => r.json()).then(setStatus).catch(() => {});
    const off = repo.onAuthChange(() => refresh());
    const onVis = () => { if (document.visibilityState === "visible" && dayStr() !== today) refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { off(); document.removeEventListener("visibilitychange", onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentWeight = useMemo(() => {
    if (weights.length) return Number([...weights].sort((a, b) => a.day.localeCompare(b.day)).at(-1)!.weight_kg);
    return profile?.start_weight_kg ? Number(profile.start_weight_kg) : null;
  }, [weights, profile]);
  const targets = useMemo(() => (profile ? targetsForProfile(profile, currentWeight) : null), [profile, currentWeight]);

  const meals = useMemo(() => recentMeals.filter((m) => m.day === today), [recentMeals, today]);
  const todayActivity = useMemo(() => activity.filter((a) => a.day === today), [activity, today]);
  const totals = useMemo(() => ({
    kcal: Math.round(sum(meals, (m) => m.kcal)),
    protein: Math.round(sum(meals, (m) => m.protein)),
    carbs: Math.round(sum(meals, (m) => m.carbs)),
    fat: Math.round(sum(meals, (m) => m.fat)),
    fibre: Math.round(sum(meals, (m) => m.fibre)),
    water: sum(water, (w) => w.amount_ml),
    activityMin: sum(todayActivity, (a) => a.minutes),
    activityKcal: sum(todayActivity, (a) => a.kcal_burned ?? 0),
  }), [meals, water, todayActivity]);

  const dayContext: DayContext | null = useMemo(() => targets ? ({
    meals, waterMl: totals.water, waterTarget: targets.waterMl, activityMin: totals.activityMin,
    kcal: totals.kcal, kcalTarget: targets.calories, protein: totals.protein, proteinTarget: targets.protein,
  }) : null, [meals, totals, targets]);

  // Auto-complete measurable challenges
  const todaysChallenges = useMemo(() => challengesForDay(today, user?.id ?? ""), [today, user]);
  const doneCount = useMemo(() => todaysChallenges.filter((c) => challengesDone.includes(c.key) || (dayContext && c.auto?.(dayContext))).length, [todaysChallenges, challengesDone, dayContext]);
  const score = useMemo(() => dayContext ? dailyScore(dayContext, doneCount) : { score: 0, parts: [] }, [dayContext, doneCount]);

  // Keep today's summary row in sync (feeds streaks, weekly reports and the family board)
  const lastSummary = useRef("");
  useEffect(() => {
    if (!ready || !user || !targets || !profile?.onboarded) return;
    const s: DailySummary = {
      day: today, score: score.score, kcal: totals.kcal, protein: totals.protein, water_ml: totals.water,
      activity_min: totals.activityMin, meals_logged: meals.length, water_met: totals.water >= targets.waterMl,
    };
    const key = JSON.stringify(s);
    if (key === lastSummary.current) return;
    lastSummary.current = key;
    const h = setTimeout(() => {
      repo.upsertSummary(s).catch(() => {});
      setSummaries((xs) => [...xs.filter((x) => x.day !== today), s].sort((a, b) => a.day.localeCompare(b.day)));
    }, 800);
    return () => clearTimeout(h);
  }, [ready, user, targets, profile, today, score.score, totals, meals.length, repo]);

  // Award badges
  useEffect(() => {
    if (!ready || !targets || !profile?.onboarded) return;
    const earned = evaluateBadges({
      meals: recentMeals, summaries, weights, startWeight: profile.start_weight_kg, proteinTarget: targets.protein, activities: activity, today,
    });
    const have = new Set(badges.map((b) => b.badge_key));
    const fresh = earned.filter((k) => !have.has(k));
    if (!fresh.length) return;
    setBadges((b) => [...b, ...fresh.map((badge_key) => ({ badge_key, earned_at: new Date().toISOString() }))]);
    repo.addBadges(fresh).catch(() => {});
    for (const k of fresh) {
      const b = BADGES.find((x) => x.key === k);
      if (b) toast({ text: `New badge: ${b.title}!`, emoji: b.emoji, tone: "good" });
    }
  }, [ready, targets, profile, recentMeals, summaries, weights, activity, badges, today, repo, toast]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    try { await fn(); } catch (e) { toast({ text: e instanceof Error ? e.message : "Something went wrong", tone: "warn", emoji: "⚠️" }); throw e; }
  }, [toast]);

  const value: Ctx = {
    repo, ready, user, profile, targets, today, meals, recentMeals, water, activity, weights, reminders, summaries,
    challengesDone, badges, currentWeight, totals, score, dayContext, status, toasts, toast, refresh,
    setProfile,
    setReminders,
    addMeal: (m) => run(async () => {
      const row = await repo.addMeal({ ...m, day: m.day ?? today } as NewMeal);
      setRecentMeals((x) => [...x, row]);
    }),
    deleteMeal: (id) => run(async () => { await repo.deleteMeal(id); setRecentMeals((x) => x.filter((m) => m.id !== id)); }),
    addWater: (ml) => run(async () => { const r = await repo.addWater(today, ml); setWater((x) => [...x, r]); }),
    deleteWater: (id) => run(async () => { await repo.deleteWater(id); setWater((x) => x.filter((w) => w.id !== id)); }),
    addActivity: (a) => run(async () => { const r = await repo.addActivity({ ...a, day: today }); setActivity((x) => [...x, r]); }),
    deleteActivity: (id) => run(async () => { await repo.deleteActivity(id); setActivity((x) => x.filter((w) => w.id !== id)); }),
    saveWeight: (day, kg) => run(async () => {
      const r = await repo.upsertWeight(day, kg);
      setWeights((x) => [...x.filter((w) => w.day !== day), r].sort((a, b) => a.day.localeCompare(b.day)));
    }),
    deleteWeight: (id) => run(async () => { await repo.deleteWeight(id); setWeights((x) => x.filter((w) => w.id !== id)); }),
    toggleChallenge: (key, done) => run(async () => {
      await repo.setChallenge(today, key, done);
      setChallengesDone((x) => (done ? [...new Set([...x, key])] : x.filter((k) => k !== key)));
    }),
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
