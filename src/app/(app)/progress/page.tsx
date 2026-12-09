"use client";
import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar as RBar } from "recharts";
import { Trash2, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header, Bar, Ring } from "@/components/ui";
import { bmi, bmiCategory } from "@/lib/nutrition";
import { BADGES, familyChallengeForWeek, loggingStreak, monthlyChanges, paceCheck, waterStreak, weeklyChanges } from "@/lib/gamification";
import { addDays, dayStr, fmtDay, weekStart, parseDay } from "@/lib/dates";
import type { Family, FamilyMemberStat } from "@/lib/types";

export default function Progress() {
  const app = useApp();
  const { profile, targets, weights, currentWeight, summaries, today, badges, score } = app;
  const [day, setDay] = useState(today);
  const [kg, setKg] = useState(currentWeight ? String(currentWeight) : "");

  const height = Number(profile?.height_cm ?? 0);
  const start = Number(profile?.start_weight_kg ?? 0);
  const target = Number(profile?.target_weight_kg ?? 0);
  const series = useMemo(() => weights.map((w) => ({ d: fmtDay(w.day), kg: Number(w.weight_kg), bmi: Math.round(bmi(Number(w.weight_kg), height) * 10) / 10 })), [weights, height]);
  const weekly = useMemo(() => weeklyChanges(weights), [weights]);
  const monthly = useMemo(() => monthlyChanges(weights), [weights]);
  const report = useMemo(() => {
    const ws = weekStart(today);
    const days = summaries.filter((s) => s.day >= ws && s.day <= today);
    const logged = days.filter((d) => d.meals_logged > 0);
    const avg = (f: (x: typeof days[number]) => number) => (logged.length ? Math.round(logged.reduce((a, x) => a + f(x), 0) / logged.length) : 0);
    const best = [...days].sort((a, b) => b.score - a.score)[0];
    return {
      from: ws, daysLogged: logged.length, avgKcal: avg((x) => x.kcal), avgProtein: avg((x) => x.protein), avgScore: avg((x) => x.score),
      waterDays: days.filter((d) => d.water_met).length, activeMin: days.reduce((a, d) => a + d.activity_min, 0), best,
    };
  }, [summaries, today]);
  const last14 = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i - 13);
    const s = summaries.find((x) => x.day === d);
    return { d: parseDay(d).getDate(), kcal: s?.kcal ?? 0, protein: s?.protein ?? 0 };
  }), [summaries, today]);

  if (!profile || !targets) return null;
  const cw = currentWeight ?? start;
  const lost = Math.round((start - cw) * 10) / 10;
  const pct = start ? Math.round(((start - cw) / start) * 1000) / 10 : 0;
  const toGo = Math.max(0, Math.round((cw - target) * 10) / 10);
  const band = bmiCategory(bmi(cw, height));
  const pace = paceCheck(weekly, cw);
  const earned = new Set(badges.map((b) => b.badge_key));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = Number(kg);
    if (!v || v < 25 || v > 400) return app.toast({ text: "Enter a weight in kg", tone: "warn" });
    if (day > dayStr()) return app.toast({ text: "Date can't be in the future", tone: "warn" });
    await app.saveWeight(day, Math.round(v * 10) / 10);
    app.toast({ text: "Weight saved. Consistency beats perfection!", emoji: "⚖️", tone: "good" });
  }

  return (
    <div className="space-y-4">
      <Header title="Progress 📈" subtitle="Slow and steady wins the race" />

      <section className="card p-4" id="log">
        <h2 className="mb-2 font-extrabold">Log weight ⚖️</h2>
        <form onSubmit={save} className="flex gap-2">
          <input className="input !w-40" type="date" value={day} max={dayStr()} onChange={(e) => setDay(e.target.value)} aria-label="Date" />
          <input className="input" type="number" inputMode="decimal" step="0.1" placeholder="kg" value={kg} onChange={(e) => setKg(e.target.value)} aria-label="Weight in kg" />
          <button className="btn-primary !px-4">Save</button>
        </form>
        <p className="mt-2 text-xs text-gray-500">Tip: weigh once a week, same day, after waking up and using the toilet, before breakfast.</p>
      </section>

      <section className="grid grid-cols-3 gap-2 text-center">
        {[["Start", `${start}`, "kg"], ["Current", `${cw}`, "kg"], ["Target", `${target}`, "kg"], ["Lost", lost > 0 ? `${lost}` : "0", `kg · ${Math.max(0, pct)}%`], ["To go", `${toGo}`, "kg"], ["BMI", `${Math.round(bmi(cw, height) * 10) / 10}`, band.label]].map(([l, v, u]) => (
          <div key={l} className="card p-3"><p className="text-[11px] font-semibold text-gray-500">{l}</p><p className="text-xl font-extrabold" style={l === "BMI" ? { color: band.color } : l === "Lost" ? { color: "#16a34a" } : undefined}>{v}</p><p className="text-[10px] text-gray-400">{u}</p></div>
        ))}
      </section>

      <div className={`rounded-2xl p-4 text-sm ring-1 ${pace.status === "fast" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-leaf-50 text-leaf-900 ring-leaf-100"}`}>
        {pace.status === "fast" ? "⚠️ " : pace.status === "up" ? "🌊 " : "🌱 "}{pace.message}
      </div>

      <section className="card p-4">
        <h2 className="font-extrabold">Weight trend</h2>
        {series.length < 2 ? <p className="muted mt-2">Log at least two weigh-ins to see your trend.</p> : (
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis domain={[(min: number) => Math.floor(Math.min(min, target) - 2), (max: number) => Math.ceil(max + 1)]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => [`${v} kg`, "Weight"]} />
                <ReferenceLine y={target} stroke="#f59e0b" strokeDasharray="5 4" label={{ value: "Target", fontSize: 10, fill: "#b45309", position: "insideTopRight" }} />
                <Line type="monotone" dataKey="kg" stroke="#16a34a" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {series.length >= 2 && (
        <section className="card p-4">
          <h2 className="font-extrabold">BMI trend</h2>
          <div className="mt-2 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <XAxis dataKey="d" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip />
                <ReferenceLine y={25} stroke="#f97316" strokeDasharray="3 3" />
                <ReferenceLine y={23} stroke="#16a34a" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="bmi" stroke="#8b5cf6" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-500">Indian cut-offs: healthy under 23, overweight 23–24.9, obese 25+.</p>
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-2 font-extrabold">Weekly & monthly changes</h2>
        {weekly.length === 0 ? <p className="muted">No weigh-ins yet.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-gray-500"><th className="py-1">Week of</th><th>Average</th><th className="text-right">Change</th></tr></thead>
            <tbody>{weekly.slice(-8).reverse().map((w) => (
              <tr key={w.week} className="border-t border-gray-100"><td className="py-1.5">{fmtDay(w.week)}</td><td>{w.avg} kg</td>
                <td className={`text-right font-bold ${w.change === null ? "text-gray-400" : w.change < 0 ? "text-leaf-700" : "text-amber-600"}`}>{w.change === null ? "—" : `${w.change > 0 ? "+" : ""}${w.change} kg`}</td></tr>
            ))}</tbody>
          </table>
        )}
        {monthly.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">{monthly.slice(-6).map((m) => (
            <span key={m.month} className="rounded-full bg-gray-50 px-3 py-1 text-xs ring-1 ring-black/5">{parseDay(m.month + "-01").toLocaleDateString("en-IN", { month: "short" })}: <b>{m.avg} kg</b>{m.change !== null && <span className={m.change < 0 ? "text-leaf-700" : "text-amber-600"}> ({m.change > 0 ? "+" : ""}{m.change})</span>}</span>
          ))}</div>
        )}
        <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-gray-600">All weigh-ins</summary>
          <ul className="mt-2 space-y-1">{[...weights].reverse().map((w) => (
            <li key={w.id} className="flex justify-between rounded-xl bg-gray-50 px-3 py-1.5"><span>{fmtDay(w.day, { day: "numeric", month: "short", year: "numeric" })}</span><b>{w.weight_kg} kg</b>
              <button onClick={() => confirm("Delete this weigh-in?") && app.deleteWeight(w.id)} className="text-gray-400" aria-label="Delete"><Trash2 size={14} /></button></li>
          ))}</ul>
        </details>
      </section>

      <section className="card p-4" id="score">
        <div className="flex items-center gap-4">
          <Ring value={score.score} max={100} size={86} stroke={9} color="#f59e0b" track="#fef3c7"><span className="text-xl font-extrabold">{score.score}</span></Ring>
          <div><h2 className="font-extrabold">Today's score</h2><p className="muted">🔥 {loggingStreak(summaries, today)}-day logging streak · 💧 {waterStreak(summaries, today)}-day water streak</p></div>
        </div>
        <div className="mt-3 space-y-2">{score.parts.map((p) => <Bar key={p.label} label={p.label} value={p.got} max={p.max} color="#f59e0b" unit="pts" />)}</div>
      </section>

      <section className="card p-4">
        <h2 className="font-extrabold">Weekly report 🗓️</h2>
        <p className="muted">Since {fmtDay(report.from, { weekday: "short", day: "numeric", month: "short" })}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <Stat l="Days logged" v={`${report.daysLogged}`} />
          <Stat l="Average score" v={`${report.avgScore}`} />
          <Stat l="Avg calories" v={`${report.avgKcal} kcal`} sub={`target ${targets.calories}`} />
          <Stat l="Avg protein" v={`${report.avgProtein} g`} sub={`target ${targets.protein} g`} />
          <Stat l="Water goal met" v={`${report.waterDays} days`} />
          <Stat l="Active minutes" v={`${report.activeMin}`} sub="goal 150/week" />
        </div>
        {report.best && report.best.score > 0 && <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm">🌟 Best day: <b>{fmtDay(report.best.day, { weekday: "long" })}</b> with a score of {report.best.score}!</p>}
        <div className="mt-3 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last14} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="d" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip />
              <ReferenceLine y={targets.calories} stroke="#f59e0b" strokeDasharray="4 3" />
              <RBar dataKey="kcal" name="kcal" fill="#22c55e" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-extrabold">Badges 🏅 <span className="text-sm font-normal text-gray-500">{earned.size}/{BADGES.length}</span></h2>
        <div className="grid grid-cols-3 gap-2">
          {BADGES.map((b) => (
            <div key={b.key} className={`rounded-2xl p-2 text-center ${earned.has(b.key) ? "bg-gradient-to-br from-amber-50 to-orange-50 ring-1 ring-amber-200" : "bg-gray-50 opacity-50 grayscale"}`} title={b.desc}>
              <div className="text-3xl">{b.emoji}</div><p className="text-xs font-bold leading-tight">{b.title}</p><p className="mt-0.5 text-[10px] leading-tight text-gray-500">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <FamilyBoard />
    </div>
  );
}

function Stat({ l, v, sub }: { l: string; v: string; sub?: string }) {
  return <div className="rounded-2xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">{l}</p><p className="font-extrabold">{v}</p>{sub && <p className="text-[10px] text-gray-400">{sub}</p>}</div>;
}

function FamilyBoard() {
  const app = useApp();
  const [family, setFamily] = useState<Family | null>(null);
  const [board, setBoard] = useState<FamilyMemberStat[]>([]);
  const [name, setName] = useState("Our Family");
  const [code, setCode] = useState("");
  const [loaded, setLoaded] = useState(false);
  const ws = weekStart(app.today);
  const ch = familyChallengeForWeek(ws);

  async function load() {
    const f = await app.repo.getFamily().catch(() => null);
    setFamily(f);
    if (f) setBoard(await app.repo.familyBoard(ws, app.today).catch(() => []));
    setLoaded(true);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [app.summaries.length]);

  async function create() {
    try { const c = await app.repo.createFamily(name); app.toast({ text: `Family created! Invite code ${c}`, emoji: "👨‍👩‍👦", tone: "good" }); await app.refresh(); await load(); } catch (e) { app.toast({ text: String((e as Error).message), tone: "warn" }); }
  }
  async function join() {
    try { await app.repo.joinFamily(code); app.toast({ text: "Joined the family!", emoji: "🎉", tone: "good" }); await app.refresh(); await load(); } catch (e) { app.toast({ text: String((e as Error).message), tone: "warn" }); }
  }
  if (!loaded) return null;

  const progress = board.length ? Math.min(1, board.reduce((a, m) => a + Math.min(1, (m[ch.metric] ?? 0) / ch.perMember), 0) / board.length) : 0;
  return (
    <section className="card p-4">
      <h2 className="mb-2 font-extrabold"><Users className="mr-1 inline" size={18} />Family challenge</h2>
      {!family ? (
        <div className="space-y-3 text-sm">
          <p className="text-gray-600">Team up with family members – see each other's streaks and cheer each other on. Only scores and % progress are shared, never your weight or meals.</p>
          <div className="flex gap-2"><input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Family name" /><button className="btn-primary shrink-0" onClick={create}>Create</button></div>
          <div className="flex gap-2"><input className="input uppercase" placeholder="Invite code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Invite code" /><button className="btn-soft shrink-0" onClick={join} disabled={code.length < 4}>Join</button></div>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500">{family.name} · invite code <b className="tracking-widest text-gray-800">{family.invite_code}</b></p>
          <div className="mt-3 rounded-2xl bg-gradient-to-r from-sky-50 to-violet-50 p-3">
            <p className="font-bold">{ch.emoji} This week: {ch.title}</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-500 transition-all" style={{ width: `${progress * 100}%` }} /></div>
            <p className="mt-1 text-xs text-gray-500">{Math.round(progress * 100)}% together {progress >= 1 ? "– challenge complete! 🎉" : ""}</p>
          </div>
          <ul className="mt-3 space-y-2">{board.sort((a, b) => b.avg_score - a.avg_score).map((m, i) => (
            <li key={m.user_id} className={`flex items-center gap-3 rounded-2xl p-3 text-sm ${m.is_me ? "bg-leaf-50 ring-1 ring-leaf-100" : "bg-gray-50"}`}>
              <span className="text-xl">{["🥇", "🥈", "🥉"][i] ?? "🎖️"}</span>
              <div className="flex-1"><p className="font-bold">{m.display_name}{m.is_me ? " (you)" : ""}</p><p className="text-xs text-gray-500">{m.days_logged} days logged · 💧 {m.water_days} · 🚶 {m.active_minutes} min</p></div>
              <div className="text-right"><p className="font-extrabold">{m.avg_score}</p><p className="text-[10px] text-gray-400">avg score</p>{m.pct_lost !== null && m.pct_lost > 0 && <p className="text-[11px] font-bold text-leaf-700">−{m.pct_lost}%</p>}</div>
            </li>
          ))}</ul>
        </>
      )}
    </section>
  );
}
