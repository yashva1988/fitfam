"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, ReferenceLine, Tooltip } from "recharts";
import { Trash2, Undo2, Bell } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Confetti, Header } from "@/components/ui";
import { WaterBottle } from "@/components/WaterBottle";
import { addDays, parseDay } from "@/lib/dates";
import { waterStreak } from "@/lib/gamification";

export default function WaterPage() {
  const app = useApp();
  const { targets, totals, water, summaries, today, profile } = app;
  const [custom, setCustom] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const history = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    const ml = d === today ? totals.water : summaries.find((s) => s.day === d)?.water_ml ?? 0;
    return { d: parseDay(d).toLocaleDateString("en-IN", { weekday: "short" }), L: Math.round(ml / 100) / 10 };
  }), [summaries, today, totals.water]);
  if (!targets) return null;
  const goal = targets.waterMl;
  const left = Math.max(0, goal - totals.water);
  const streak = waterStreak(summaries, today);
  const cautious = profile?.medical_conditions.some((c) => c === "kidney" || c === "heart");

  async function add(ml: number) {
    if (!ml || ml < 10 || ml > 3000) return app.toast({ text: "Enter between 10 and 3000 ml", tone: "warn" });
    const before = totals.water;
    await app.addWater(ml);
    if (before < goal && before + ml >= goal) {
      setCelebrate(true); setTimeout(() => setCelebrate(false), 1600);
      app.toast({ text: "Hydration goal reached! 🎉", tone: "good" });
    }
    if (before + ml > goal + 1500) app.toast({ text: "That's plenty for today – no need to force more water.", tone: "info", emoji: "💧" });
  }

  return (
    <div className="space-y-4">
      <Header title="Water 💧" subtitle={streak > 1 ? `💧 ${streak}-day hydration streak` : "Small sips through the day"} />
      <section className="card relative flex flex-col items-center p-6">
        <Confetti show={celebrate} />
        <WaterBottle value={totals.water} max={goal} height={240} />
        <p className="mt-3 text-3xl font-extrabold text-sky-700">{(totals.water / 1000).toFixed(2)} L</p>
        <p className="muted">{left > 0 ? `${left} ml left of ${(goal / 1000).toFixed(1)} L` : "Goal met – well done!"}</p>
        <div className="mt-4 grid w-full grid-cols-3 gap-2">
          {[{ ml: 150, e: "🥃", t: "Small glass" }, { ml: 250, e: "🥛", t: "Glass" }, { ml: 500, e: "🍶", t: "Bottle" }].map((b) => (
            <button key={b.ml} onClick={() => add(b.ml)} className="rounded-2xl bg-sky-50 p-3 text-center ring-1 ring-sky-100 active:scale-95">
              <span className="block text-2xl">{b.e}</span><span className="block font-extrabold text-sky-700">+{b.ml} ml</span><span className="text-[11px] text-gray-500">{b.t}</span>
            </button>
          ))}
        </div>
        <form className="mt-3 flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); add(Number(custom)); setCustom(""); }}>
          <input className="input" type="number" inputMode="numeric" placeholder="Custom ml" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom amount in ml" />
          <button className="btn-primary !bg-water !shadow-sky-500/25">Add</button>
        </form>
        {water.length > 0 && (
          <button className="btn-ghost mt-2 text-sm" onClick={() => app.deleteWater(water[water.length - 1].id)}><Undo2 size={16} /> Undo last</button>
        )}
      </section>

      <section className="card p-4">
        <h2 className="mb-2 font-extrabold">Today's log</h2>
        {water.length === 0 ? <p className="muted">Nothing yet – start with a glass now 🥛</p> : (
          <ul className="space-y-1.5">{[...water].reverse().map((w) => (
            <li key={w.id} className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-sm">
              <span>💧 {w.amount_ml} ml</span>
              <span className="text-gray-400">{new Date(w.logged_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
              <button onClick={() => app.deleteWater(w.id)} className="text-gray-400" aria-label="Delete"><Trash2 size={15} /></button>
            </li>
          ))}</ul>
        )}
      </section>

      <section className="card p-4">
        <h2 className="mb-2 font-extrabold">Last 7 days</h2>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={history} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
              <XAxis dataKey="d" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} unit="L" />
              <Tooltip formatter={(v) => [`${v} L`, "Water"]} />
              <ReferenceLine y={goal / 1000} stroke="#0ea5e9" strokeDasharray="4 3" />
              <Bar dataKey="L" fill="#38bdf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card space-y-2 p-4 text-sm text-gray-600">
        <p>🎯 Your goal of <b>{(goal / 1000).toFixed(1)} L</b> includes water, buttermilk, tea and soups. Change it in Profile → Targets.</p>
        {cautious && <p className="rounded-xl bg-amber-50 p-3 text-amber-900">Heart or kidney condition: follow your doctor's fluid advice – it may be lower than this.</p>}
        <Link href="/profile#reminders" className="btn-soft w-full"><Bell size={16} /> Hydration reminder schedule</Link>
      </section>
    </div>
  );
}
