import type { MealType, Profile, Reminder, ReminderKind } from "./types";
import { MEAL_LABEL } from "./types";

export const KIND_META: Record<ReminderKind, { emoji: string; label: string; url: string }> = {
  breakfast: { emoji: "🌅", label: "Breakfast", url: "/plan" },
  mid_morning: { emoji: "🍎", label: "Mid-morning snack", url: "/plan" },
  lunch: { emoji: "🍛", label: "Lunch", url: "/plan" },
  evening_snack: { emoji: "☕", label: "Evening snack", url: "/plan" },
  dinner: { emoji: "🌙", label: "Dinner", url: "/plan" },
  water: { emoji: "💧", label: "Water", url: "/water" },
  exercise: { emoji: "🚶", label: "Exercise", url: "/home" },
  weigh_in: { emoji: "⚖️", label: "Weigh-in", url: "/progress" },
};

function toMin(t: string) {
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  return h * 60 + (m || 0);
}
function fromMin(n: number) {
  const x = ((n % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
}

export function defaultReminders(p: Pick<Profile, "meal_times" | "wake_time" | "sleep_time">): Omit<Reminder, "id">[] {
  const meals: MealType[] = ["breakfast", "mid_morning", "lunch", "evening_snack", "dinner"];
  const all = [0, 1, 2, 3, 4, 5, 6];
  const out: Omit<Reminder, "id">[] = meals.map((m) => ({
    kind: m, label: `${MEAL_LABEL[m]} time`, time: p.meal_times[m], days: all, enabled: true,
  }));
  const wake = toMin(p.wake_time), sleep = toMin(p.sleep_time);
  out.push({
    kind: "water", label: "Sip some water", time: fromMin(wake + 30), end_time: fromMin(Math.max(wake + 90, sleep - 60)),
    interval_min: 90, days: all, enabled: true,
  });
  out.push({ kind: "exercise", label: "30-minute walk", time: "18:30", days: [1, 2, 3, 4, 5, 6], enabled: true });
  out.push({ kind: "weigh_in", label: "Weekly weigh-in (before breakfast)", time: fromMin(wake + 15), days: [0], enabled: true });
  return out;
}

/** All clock times (HH:MM) a reminder fires on a given day. */
export function slotsForDay(r: Pick<Reminder, "time" | "end_time" | "interval_min">) {
  const start = toMin(r.time);
  if (!r.interval_min || !r.end_time) return [fromMin(start)];
  const end = toMin(r.end_time);
  const out: string[] = [];
  for (let t = start; t <= end && out.length < 24; t += r.interval_min) out.push(fromMin(t));
  return out;
}

/** Date parts for "now" in a time zone (server cron runs in UTC). */
export function localParts(now: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  });
  const parts = Object.fromEntries(f.formatToParts(now).map((p) => [p.type, p.value]));
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    dow: dows.indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export interface DueSlot<R> { reminder: R; slot: string; slotKey: string }

/** Slots that became due within the last `windowMin` minutes (inclusive of now). */
export function dueSlots<R extends Pick<Reminder, "id" | "time" | "end_time" | "interval_min" | "days" | "enabled">>(
  reminders: R[], now: { day: string; dow: number; minutes: number }, windowMin = 10
): DueSlot<R>[] {
  const out: DueSlot<R>[] = [];
  for (const r of reminders) {
    if (!r.enabled || !r.days.includes(now.dow)) continue;
    for (const s of slotsForDay(r)) {
      const m = toMin(s);
      if (m <= now.minutes && m > now.minutes - windowMin) out.push({ reminder: r, slot: s, slotKey: `${now.day}T${s}` });
    }
  }
  return out;
}

/** Next upcoming slots today, for the dashboard. */
export function upcomingToday(reminders: Reminder[], now: Date, limit = 4) {
  const mins = now.getHours() * 60 + now.getMinutes();
  const dow = now.getDay();
  const list: { reminder: Reminder; slot: string }[] = [];
  for (const r of reminders) {
    if (!r.enabled || !r.days.includes(dow)) continue;
    for (const s of slotsForDay(r)) if (toMin(s) > mins) list.push({ reminder: r, slot: s });
  }
  return list.sort((a, b) => toMin(a.slot) - toMin(b.slot)).slice(0, limit);
}

const BODIES: Record<ReminderKind, string[]> = {
  breakfast: ["Good morning! A protein-rich breakfast keeps you full till lunch.", "Breakfast time – check today's plan for your idli/dosa portion."],
  mid_morning: ["Snack time: a fruit, sundal or buttermilk works great.", "A small mid-morning snack stops lunch-time over-eating."],
  lunch: ["Lunch time! Fill half your plate with poriyal & keerai.", "Time for lunch – rice portion as per your plan, sambar & veggies generous."],
  evening_snack: ["Evening snack: roasted gram + coffee/tea with less sugar?", "Feeling peckish? Sundal or buttermilk is a great pick."],
  dinner: ["Dinner time – keep it light and finish 2–3 hours before bed.", "Dinner time! Check your plan for tonight's portion."],
  water: ["Time for a glass of water 💧", "A quick sip of water keeps you fresh."],
  exercise: ["A 30-minute walk is waiting for you 🚶", "Move a little today – every step counts!"],
  weigh_in: ["Weekly weigh-in: same time, same scale, before breakfast.", "Time to log your weight – consistency matters more than the number."],
};

export function reminderMessage(r: Pick<Reminder, "kind" | "label">, seed = 0) {
  const meta = KIND_META[r.kind];
  const bodies = BODIES[r.kind];
  return { title: `${meta.emoji} ${r.label}`, body: bodies[seed % bodies.length], url: meta.url, tag: `fitfam-${r.kind}` };
}
