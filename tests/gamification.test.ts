import { describe, it, expect } from "vitest";
import { dailyScore, loggingStreak, evaluateBadges, weeklyChanges, paceCheck, challengesForDay, familyChallengeForWeek, monthlyChanges } from "@/lib/gamification";
import { dueSlots, slotsForDay, localParts, defaultReminders, upcomingToday } from "@/lib/reminders";
import type { WeightLog, DailySummary, Reminder } from "@/lib/types";

describe("scores & streaks", () => {
  it("full day scores 100, empty day 0", () => {
    const meals = ["breakfast", "lunch", "dinner"].map((t) => ({ meal_type: t, items: [] })) as never;
    expect(dailyScore({ meals, waterMl: 3000, waterTarget: 3000, activityMin: 30, kcal: 2100, kcalTarget: 2150, protein: 110, proteinTarget: 110 }, 3).score).toBe(100);
    expect(dailyScore({ meals: [], waterMl: 0, waterTarget: 3000, activityMin: 0, kcal: 0, kcalTarget: 2150, protein: 0, proteinTarget: 110 }, 0).score).toBe(0);
  });
  it("streak counts back from today or yesterday", () => {
    const s = (day: string, n = 1) => ({ day, meals_logged: n });
    expect(loggingStreak([s("2026-12-07"), s("2026-12-08"), s("2026-12-09")], "2026-12-09")).toBe(3);
    expect(loggingStreak([s("2026-12-07"), s("2026-12-08")], "2026-12-09")).toBe(2);
    expect(loggingStreak([s("2026-12-06"), s("2026-12-08")], "2026-12-09")).toBe(1);
  });
  it("three distinct daily challenges", () => {
    const c = challengesForDay("2026-12-09", "y");
    expect(new Set(c.map((x) => x.key)).size).toBe(3);
  });
  it("family challenge rotates weekly", () => {
    expect(familyChallengeForWeek("2026-12-07").key).not.toBe(familyChallengeForWeek("2026-12-14").key);
  });
});

describe("weight progress", () => {
  const w = (day: string, kg: number): WeightLog => ({ id: day, day, weight_kg: kg });
  it("weekly and monthly changes", () => {
    const ch = weeklyChanges([w("2026-11-02", 130), w("2026-11-09", 129.4), w("2026-11-16", 128.9)]);
    expect(ch.map((c) => c.change)).toEqual([null, -0.6, -0.5]);
    expect(paceCheck(ch, 128.9).status).toBe("steady");
    expect(monthlyChanges([w("2026-10-30", 131), w("2026-11-20", 129)])[1].change).toBe(-2);
  });
  it("does not celebrate rapid loss", () => {
    const ch = weeklyChanges([w("2026-11-02", 130), w("2026-11-09", 127.5), w("2026-11-16", 125.4)]);
    expect(paceCheck(ch, 125.4).status).toBe("fast");
  });
  it("awards milestone badges", () => {
    const sums: DailySummary[] = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-0${i + 1}`, score: 92, kcal: 2000, protein: 110, water_ml: 3000, activity_min: 30, meals_logged: 3, water_met: true }));
    const b = evaluateBadges({ meals: [{ source: "photo" }], summaries: sums, weights: [w("2026-11-02", 130), w("2026-11-09", 128.8), w("2026-11-16", 127), w("2026-11-23", 123)], startWeight: 130, proteinTarget: 110, activities: [], today: "2026-12-07" });
    expect(b).toEqual(expect.arrayContaining(["first_meal", "first_snap", "streak_7", "hydration_7", "perfect_day", "protein_5", "weigh_4", "lost_1", "lost_5", "pct_5"]));
    expect(b).not.toContain("pct_10");
  });
});

describe("reminders", () => {
  const water: Reminder = { id: "w", kind: "water", label: "Water", time: "07:00", end_time: "21:30", interval_min: 90, days: [0, 1, 2, 3, 4, 5, 6], enabled: true };
  it("expands interval reminders", () => {
    expect(slotsForDay(water)).toEqual(["07:00", "08:30", "10:00", "11:30", "13:00", "14:30", "16:00", "17:30", "19:00", "20:30"]);
  });
  it("converts UTC to India time correctly", () => {
    const p = localParts(new Date("2026-12-09T02:35:00Z"), "Asia/Kolkata");
    expect(p).toEqual({ day: "2026-12-09", dow: 3, minutes: 8 * 60 + 5 });
  });
  it("finds due slots within the cron window only", () => {
    const due = dueSlots([water], { day: "2026-12-09", dow: 3, minutes: 8 * 60 + 35 }, 10);
    expect(due.map((d) => d.slotKey)).toEqual(["2026-12-09T08:30"]);
    expect(dueSlots([water], { day: "2026-12-09", dow: 3, minutes: 8 * 60 + 45 }, 10)).toHaveLength(0);
    expect(dueSlots([{ ...water, days: [1] }], { day: "2026-12-09", dow: 3, minutes: 8 * 60 + 35 }, 10)).toHaveLength(0);
  });
  it("default reminders cover meals, water, exercise and weigh-in", () => {
    const d = defaultReminders({ meal_times: { breakfast: "08:00", mid_morning: "11:00", lunch: "13:30", evening_snack: "17:00", dinner: "20:30" }, wake_time: "06:30", sleep_time: "22:30" });
    expect(d.map((r) => r.kind)).toEqual(["breakfast", "mid_morning", "lunch", "evening_snack", "dinner", "water", "exercise", "weigh_in"]);
    const up = upcomingToday(d.map((r, i) => ({ ...r, id: String(i) })), new Date("2026-12-09T12:00:00"));
    expect(up[0].slot >= "12:00").toBe(true);
  });
});
