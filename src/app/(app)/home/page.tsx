"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bar as RBar, BarChart, Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from "recharts";
import { Camera, Search, Sparkles, Plus, Trash2, Check, Bell, Flame, Footprints, ChevronRight } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Bar, Ring, SafetyCard, Sheet, Confetti } from "@/components/ui";
import { MEAL_EMOJI, MEAL_LABEL, MEAL_TYPES } from "@/lib/types";
import { challengesForDay, loggingStreak, motivation } from "@/lib/gamification";
import { safetyAdvice, ACTIVITY_TYPES, activityKcal } from "@/lib/nutrition";
import { upcomingToday, KIND_META } from "@/lib/reminders";
import { addDays, fmtDay, fmtTime, parseDay } from "@/lib/dates";
import { WaterBottle } from "@/components/WaterBottle";

export default function Home() {
  const app = useApp();
  const { profile, targets, totals, meals, today, score, summaries, weights, reminders, currentWeight, dayContext, challengesDone } = app;
  const [actOpen, setActOpen] = useState(false);
  const [hideSafety, setHideSafety] = useState(() => typeof localStorage !== "undefined" && localStorage.getItem("fitfam-hide-safety") === today);
  const [celebrate, setCelebrate] = useState(false);

  const streak = loggingStreak(summaries, today);
  const now = new Date();
  const challenges = challengesForDay(today, app.user?.id ?? "");
  const upcoming = upcomingToday(reminders, now, 3);
  const supervise = targets ? safetyAdvice(profile!, targets.bmi).find((a) => a.level === "supervise") : undefined;

  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    const s = summaries.find((x) => x.day === d);
    return { d: parseDay(d).toLocaleDateString("en-IN", { weekday: "narrow" }), kcal: s?.kcal ?? 0, score: s?.score ?? 0 };
  }), [summaries, today]);
  const weightSeries = useMemo(() => weights.slice(-12).map((w) => ({ d: fmtDay(w.day), kg: Number(w.weight_kg) })), [weights]);

  if (!profile || !targets) return null;
  const remaining = targets.calories - totals.kcal;
  const start = Number(profile.start_weight_kg);
  const lost = currentWeight ? Math.round((start - currentWeight) * 10) / 10 : 0;

  async function quickWater(ml: number) {
    const before = totals.water;
    await app.addWater(ml);
    if (before < targets!.waterMl && before + ml >= targets!.waterMl) { setCelebrate(true); app.toast({ text: "Water goal reached! 💧", tone: "good" }); setTimeout(() => setCelebrate(false), 1500); }
  }

  return (
    <div className="space-y-4">
      <div className="safe-top flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-500">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="h-title">Vanakkam, {profile.display_name.split(" ")[0]} 👋</h1>
        </div>
        <Link href="/progress#score" aria-label={`Daily score ${score.score}`}>
          <Ring value={score.score} max={100} size={62} stroke={7} color="#f59e0b" track="#fef3c7">
            <span className="text-sm font-extrabold">{score.score}</span>
          </Ring>
        </Link>
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-leaf-600 via-emerald-500 to-teal-500 p-4 text-white shadow-lg shadow-leaf-600/20">
        <div className="absolute -right-6 -top-6 text-8xl opacity-15">🍃</div>
        <p className="text-sm font-semibold text-white/80">{streak > 0 ? `🔥 ${streak}-day streak` : "Today's thought"}</p>
        <p className="mt-1 text-lg font-bold leading-snug">{motivation(now, streak, meals.length)}</p>
      </div>

      {supervise && !hideSafety && (
        <div>
          <SafetyCard advice={supervise} />
          <button className="mt-1 w-full text-right text-xs font-semibold text-rose-700" onClick={() => { localStorage.setItem("fitfam-hide-safety", today); setHideSafety(true); }}>Hide today</button>
        </div>
      )}

      {/* Calories */}
      <section className="card p-5" aria-label="Calories">
        <div className="flex items-center gap-5">
          <Ring value={totals.kcal} max={targets.calories} size={136} stroke={13} color={remaining < 0 ? "#f59e0b" : "#16a34a"}>
            <div>
              <p className="text-2xl font-extrabold leading-none">{Math.abs(remaining)}</p>
              <p className="mt-1 text-[11px] font-semibold text-gray-500">{remaining >= 0 ? "kcal left" : "kcal over"}</p>
            </div>
          </Ring>
          <div className="flex-1 space-y-3">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Eaten</span><b>{totals.kcal} kcal</b></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Target</span><b>{targets.calories} kcal</b></div>
            <Bar label="Protein" emoji="💪" value={totals.protein} max={targets.protein} color="#8b5cf6" />
            <Bar label="Fibre" emoji="🌿" value={totals.fibre} max={targets.fibre} color="#16a34a" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Bar label="Carbs" value={totals.carbs} max={targets.carbs} color="#f59e0b" />
          <Bar label="Fat" value={totals.fat} max={targets.fat} color="#f97316" />
        </div>
        {remaining < 0 && <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">A little over today – totally fine. One day doesn't decide your progress. 🌱</p>}
      </section>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3">
        <Link href="/snap" className="card flex flex-col items-center gap-1 p-3 text-center active:scale-95"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-100 text-sambar"><Camera /></span><span className="text-xs font-bold">Snap meal</span></Link>
        <Link href="/snap?tab=search" className="card flex flex-col items-center gap-1 p-3 text-center active:scale-95"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-100 text-leaf-700"><Search /></span><span className="text-xs font-bold">Add food</span></Link>
        <Link href="/plan?tab=suggest" className="card flex flex-col items-center gap-1 p-3 text-center active:scale-95"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-100 text-protein"><Sparkles /></span><span className="text-xs font-bold">What can I eat?</span></Link>
      </div>

      {/* Water */}
      <section className="card relative flex items-center gap-4 p-4" aria-label="Water">
        <Confetti show={celebrate} />
        <Link href="/water" aria-label="Open water tracker"><WaterBottle value={totals.water} max={targets.waterMl} height={110} /></Link>
        <div className="flex-1">
          <div className="flex items-baseline justify-between">
            <h2 className="font-extrabold">Water 💧</h2>
            <Link href="/water" className="text-xs font-semibold text-water">History <ChevronRight className="inline" size={12} /></Link>
          </div>
          <p className="text-sm text-gray-500"><b className="text-lg text-gray-800">{(totals.water / 1000).toFixed(2)} L</b> of {(targets.waterMl / 1000).toFixed(1)} L · {Math.max(0, targets.waterMl - totals.water)} ml to go</p>
          <div className="mt-2 flex gap-2">
            {[150, 250, 500].map((ml) => <button key={ml} onClick={() => quickWater(ml)} className="flex-1 rounded-full bg-sky-100 py-2 text-sm font-bold text-sky-700 active:scale-95">+{ml}</button>)}
          </div>
        </div>
      </section>

      {/* Today's meals */}
      <section className="card p-4" aria-label="Today's meals">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">Today's meals 🍽️</h2><Link href="/plan" className="text-xs font-semibold text-leaf-700">See plan →</Link></div>
        <ul className="divide-y divide-gray-100">
          {MEAL_TYPES.map((mt) => {
            const list = meals.filter((m) => m.meal_type === mt);
            return (
              <li key={mt} className="py-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{MEAL_EMOJI[mt]}</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{MEAL_LABEL[mt]} <span className="font-normal text-gray-400">· {fmtTime(profile.meal_times[mt])}</span></p>
                    {list.length === 0 && <p className="text-xs text-gray-400">Not logged yet</p>}
                  </div>
                  <Link href={`/snap?meal=${mt}`} className="grid h-8 w-8 place-items-center rounded-full bg-leaf-50 text-leaf-700" aria-label={`Add ${MEAL_LABEL[mt]}`}><Plus size={16} /></Link>
                </div>
                {list.map((m) => (
                  <div key={m.id} className="ml-11 mt-1.5 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 text-sm">
                    <span className="flex-1 truncate">{m.source === "photo" ? "📸 " : ""}{m.title}</span>
                    <b>{Math.round(m.kcal)}</b><span className="text-xs text-gray-400">kcal</span>
                    <button onClick={() => confirm("Remove this meal?") && app.deleteMeal(m.id)} className="text-gray-400 hover:text-chili" aria-label="Delete meal"><Trash2 size={15} /></button>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Challenges */}
      <section className="card p-4" aria-label="Daily challenges">
        <h2 className="mb-2 font-extrabold">Today's challenges 🎯</h2>
        <ul className="space-y-2">
          {challenges.map((c) => {
            const auto = dayContext ? c.auto?.(dayContext) ?? false : false;
            const done = auto || challengesDone.includes(c.key);
            return (
              <li key={c.key}>
                <button disabled={auto} onClick={() => app.toggleChallenge(c.key, !done)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left text-sm transition ${done ? "bg-leaf-50 text-leaf-800" : "bg-gray-50"}`}>
                  <span className={`grid h-7 w-7 place-items-center rounded-full border-2 ${done ? "border-leaf-600 bg-leaf-600 text-white" : "border-gray-300"}`}>{done && <Check size={14} />}</span>
                  <span className="text-lg">{c.emoji}</span>
                  <span className={`flex-1 font-semibold ${done ? "line-through decoration-2 opacity-70" : ""}`}>{c.title}</span>
                  {c.auto && <span className="text-[10px] font-bold uppercase text-gray-400">auto</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Activity */}
      <section className="card p-4" aria-label="Activity">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">Activity <Footprints className="inline" size={18} /></h2>
          <button className="text-xs font-semibold text-leaf-700" onClick={() => setActOpen(true)}>+ Log activity</button>
        </div>
        <div className="mt-2 flex items-center gap-4">
          <Ring value={totals.activityMin} max={30} size={74} stroke={8} color="#f97316" track="#ffedd5"><span className="text-sm font-extrabold">{totals.activityMin}′</span></Ring>
          <div className="flex-1 text-sm">
            <p><b>{totals.activityMin}</b> of 30 active minutes</p>
            <p className="text-gray-500"><Flame className="inline text-sambar" size={14} /> ≈ {totals.activityKcal} kcal burned (estimate)</p>
            <div className="mt-2 flex gap-2">
              {[15, 30].map((m) => (
                <button key={m} className="rounded-full bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-700 active:scale-95"
                  onClick={() => app.addActivity({ kind: "walk", minutes: m, kcal_burned: activityKcal("walk", m, currentWeight ?? start) })}>🚶 +{m} min walk</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming reminders */}
      <section className="card p-4" aria-label="Upcoming reminders">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">Coming up <Bell className="inline" size={16} /></h2><Link href="/profile#reminders" className="text-xs font-semibold text-leaf-700">Edit</Link></div>
        {upcoming.length === 0 ? <p className="muted">No more reminders today. Rest well 🌙</p> : (
          <ul className="space-y-1.5">{upcoming.map((u, i) => (
            <li key={i} className="flex items-center gap-3 text-sm"><span className="w-16 font-bold text-gray-700">{fmtTime(u.slot)}</span><span>{KIND_META[u.reminder.kind].emoji}</span><span className="text-gray-600">{u.reminder.label}</span></li>
          ))}</ul>
        )}
      </section>

      {/* Weight + week */}
      <section className="card p-4" aria-label="Weekly progress">
        <div className="flex items-center justify-between"><h2 className="font-extrabold">Weight progress ⚖️</h2><Link href="/progress" className="text-xs font-semibold text-leaf-700">Log weight →</Link></div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-gray-50 p-2"><p className="text-[11px] text-gray-500">Current</p><p className="font-extrabold">{currentWeight} kg</p></div>
          <div className="rounded-2xl bg-gray-50 p-2"><p className="text-[11px] text-gray-500">Target</p><p className="font-extrabold">{profile.target_weight_kg} kg</p></div>
          <div className="rounded-2xl bg-leaf-50 p-2"><p className="text-[11px] text-gray-500">Lost</p><p className="font-extrabold text-leaf-700">{lost > 0 ? `${lost} kg` : "—"}</p></div>
        </div>
        {weightSeries.length > 1 && (
          <div className="mt-3 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightSeries} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                <XAxis dataKey="d" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => [`${v} kg`, "Weight"]} />
                <Line type="monotone" dataKey="kg" stroke="#16a34a" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="mt-3 text-xs font-semibold text-gray-500">This week's calories</p>
        <div className="h-24">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={week} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <XAxis dataKey="d" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <ReferenceLine y={targets.calories} stroke="#f59e0b" strokeDasharray="4 3" />
              <RBar dataKey="kcal" fill="#22c55e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <ActivitySheet open={actOpen} onClose={() => setActOpen(false)} />
    </div>
  );
}

function ActivitySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const [kind, setKind] = useState("walk");
  const [min, setMin] = useState(30);
  const [steps, setSteps] = useState("");
  const kg = app.currentWeight ?? 70;
  const todays = app.activity.filter((a) => a.day === app.today);
  async function save() {
    await app.addActivity({ kind, minutes: min, steps: steps ? Number(steps) : null, kcal_burned: activityKcal(kind, min, kg) });
    app.toast({ text: "Activity logged – great job!", emoji: "💪", tone: "good" });
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="Log activity">
      <div className="grid grid-cols-3 gap-2">
        {ACTIVITY_TYPES.map((a) => (
          <button key={a.key} onClick={() => setKind(a.key)} className={`rounded-2xl border p-2 text-center text-xs font-semibold ${kind === a.key ? "border-leaf-600 bg-leaf-50" : "border-gray-200"}`}>
            <span className="block text-2xl">{a.emoji}</span>{a.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label><span className="label">Minutes</span><input className="input" type="number" inputMode="numeric" min={1} max={600} value={min} onChange={(e) => setMin(Number(e.target.value))} /></label>
        <label><span className="label">Steps (optional)</span><input className="input" type="number" inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
      </div>
      <p className="muted mt-2">≈ {activityKcal(kind, min, kg)} kcal burned. FitFam doesn't add these back to your food budget – estimates often run high.</p>
      <button className="btn-primary mt-4 w-full" onClick={save} disabled={!min}>Save activity</button>
      {todays.length > 0 && (
        <ul className="mt-4 space-y-1.5">{todays.map((a) => (
          <li key={a.id} className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-sm">
            <span>{ACTIVITY_TYPES.find((t) => t.key === a.kind)?.emoji} {a.minutes} min {a.steps ? `· ${a.steps} steps` : ""}</span>
            <button onClick={() => app.deleteActivity(a.id)} aria-label="Delete activity" className="text-gray-400"><Trash2 size={15} /></button>
          </li>
        ))}</ul>
      )}
    </Sheet>
  );
}
