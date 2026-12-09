"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RefreshCw, Check, ChevronDown, Sparkles, ShoppingBasket, Repeat } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header, Spinner, Ring } from "@/components/ui";
import { Chips } from "@/components/ProfileSections";
import { DayPlan, generateDayPlan, PANTRY, PlannedMeal, PlannedOption, suggestFood, swapMeal } from "@/lib/planner";
import { addDays, fmtDay, fmtTime } from "@/lib/dates";
import { MEAL_EMOJI, MEAL_LABEL, MealType, DietType } from "@/lib/types";

export default function PlanPage() {
  return <Suspense><Plan /></Suspense>;
}

function Plan() {
  const params = useSearchParams();
  const [tab, setTab] = useState<"plan" | "suggest">(params.get("tab") === "suggest" ? "suggest" : "plan");
  return (
    <div className="space-y-4">
      <Header title="Diet plan 🍛" subtitle="Traditional South Indian, portioned for you" />
      <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm font-bold shadow-sm ring-1 ring-black/5">
        <button onClick={() => setTab("plan")} className={`rounded-full py-2.5 ${tab === "plan" ? "bg-leaf-600 text-white" : "text-gray-500"}`}>📅 Meal plan</button>
        <button onClick={() => setTab("suggest")} className={`rounded-full py-2.5 ${tab === "suggest" ? "bg-protein text-white" : "text-gray-500"}`}><Sparkles className="mr-1 inline" size={15} />What can I eat?</button>
      </div>
      {tab === "plan" ? <PlanTab /> : <SuggestTab />}
    </div>
  );
}

function PlanTab() {
  const app = useApp();
  const { profile, targets, repo, today, recentMeals } = app;
  const [day, setDay] = useState(today);
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [pantryOpen, setPantryOpen] = useState(false);

  const build = useCallback(async (salt = "") => {
    if (!profile || !targets) return;
    const prev = await repo.listPlans(addDays(day, -2), addDays(day, -1)).catch(() => []);
    const p = generateDayPlan({
      day, userKey: (app.user?.id ?? "") + salt, targets, profile,
      avoidTemplateIds: prev.flatMap((x) => x.meals.map((m) => m.template_id)),
      recentFoodIds: recentMeals.flatMap((m) => m.items.map((i) => i.food_id ?? "")).filter(Boolean),
    });
    setPlan(p);
    await repo.savePlan(day, p).catch(() => {});
  }, [profile, targets, repo, day, app.user, recentMeals]);

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true);
      const saved = await repo.getPlan(day).catch(() => null);
      if (!live) return;
      // regenerate when targets changed since the plan was made
      if (saved && targets && Math.abs(saved.calories - targets.calories) < 50) setPlan(saved);
      else await build();
      setLoading(false);
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, targets?.calories, profile?.diet_type, profile?.allergies.join(), profile?.pantry.join()]);

  async function setDiet(diet_type: DietType) {
    const p = await repo.updateProfile({ diet_type });
    app.setProfile(p);
  }
  async function setPantry(pantry: string[]) {
    const p = await repo.updateProfile({ pantry });
    app.setProfile(p);
  }
  async function swap(mt: MealType, i: number) {
    if (!plan) return;
    const p = swapMeal(plan, mt, i);
    setPlan(p);
    await repo.savePlan(day, p).catch(() => {});
  }

  if (!profile || !targets) return null;
  const loggedTypes = new Set(app.meals.map((m) => m.meal_type));

  return (
    <>
      <div className="flex items-center gap-2">
        {[today, addDays(today, 1)].map((d, i) => (
          <button key={d} onClick={() => setDay(d)} className={day === d ? "chip-on" : "chip-off"}>{i === 0 ? "Today" : "Tomorrow"} · {fmtDay(d)}</button>
        ))}
        <button className="ml-auto rounded-full p-2 text-leaf-700 hover:bg-leaf-50" onClick={() => build(String(Date.now()))} aria-label="New plan"><RefreshCw size={20} /></button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["veg", "🥦 Veg"], ["egg", "🥚 Egg"], ["nonveg", "🍗 Non-veg"]] as [DietType, string][]).map(([k, l]) => (
          <button key={k} className={profile.diet_type === k ? "chip-on" : "chip-off"} onClick={() => setDiet(k)}>{l}</button>
        ))}
        <button className="chip-off" onClick={() => setPantryOpen(!pantryOpen)}><ShoppingBasket size={14} /> At home{profile.pantry.length ? ` (${profile.pantry.length})` : ""}</button>
      </div>
      {pantryOpen && (
        <div className="card p-4"><p className="muted mb-2">Tick what you have – plans will prefer these.</p><Chips options={PANTRY} value={profile.pantry} onChange={setPantry} /></div>
      )}

      {loading || !plan ? <div className="card grid place-items-center p-10"><Spinner label="Cooking up your plan…" /></div> : (
        <>
          <section className="card flex items-center gap-4 p-4">
            <Ring value={plan.totals.kcal} max={plan.calories} size={84} stroke={9}><span className="text-sm font-extrabold">{plan.totals.kcal}</span></Ring>
            <div className="text-sm">
              <p><b>{plan.totals.kcal}</b> / {plan.calories} kcal planned</p>
              <p className="text-protein">💪 {Math.round(plan.totals.protein)} g protein <span className="text-gray-400">(goal {plan.protein})</span></p>
              <p className="text-leaf-700">🌿 {Math.round(plan.totals.fibre)} g fibre <span className="text-gray-400">(goal {plan.fibre})</span></p>
            </div>
          </section>
          {plan.meals.map((m) => (
            <MealCard key={m.meal_type} m={{ ...m, time: profile.meal_times[m.meal_type] }} logged={day === today && loggedTypes.has(m.meal_type)} canLog={day === today} onSwap={(i) => swap(m.meal_type, i)} />
          ))}
          <section className="card space-y-1.5 p-4 text-sm text-gray-600">
            {plan.notes.map((n) => <p key={n}>💡 {n}</p>)}
            <p>🥗 Fill up on extra poriyal, salad or clear soup any time you're hungry.</p>
          </section>
        </>
      )}
    </>
  );
}

function ItemsList({ o }: { o: PlannedOption }) {
  return (
    <ul className="space-y-1">
      {o.items.map((it, i) => (
        <li key={i} className="flex items-center gap-2 text-sm">
          <span className="text-lg">{it.emoji}</span>
          <span className="flex-1"><b>{it.name}</b> <span className="text-gray-500">– {it.portion}{it.grams ? ` (≈${it.grams} g)` : ""}</span></span>
          <span className="text-gray-500">{it.kcal}</span>
        </li>
      ))}
    </ul>
  );
}

function MealCard({ m, logged, canLog, onSwap }: { m: PlannedMeal; logged: boolean; canLog: boolean; onSwap: (i: number) => void }) {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function log(o: PlannedOption) {
    setBusy(true);
    try {
      await app.addMeal({
        meal_type: m.meal_type, source: "plan", title: o.title,
        items: o.items.map((i) => ({ name: i.name, food_id: i.food_id, qty: i.qty, unit: i.portion, grams: i.grams, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat, fibre: i.fibre })),
        ...o.totals,
      });
      app.toast({ text: `${MEAL_LABEL[m.meal_type]} logged · ${o.totals.kcal} kcal`, emoji: "✅", tone: "good" });
    } catch { /* toast shown */ }
    setBusy(false);
  }
  return (
    <section className="card overflow-hidden" aria-label={m.label}>
      <div className="flex items-center gap-3 bg-gradient-to-r from-amber-50 to-transparent px-4 pt-4">
        <span className="text-3xl">{MEAL_EMOJI[m.meal_type]}</span>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-turmeric">{m.label} · {fmtTime(m.time)}</p>
          <h3 className="font-extrabold leading-tight">{m.title}</h3>
        </div>
        <div className="text-right"><p className="font-extrabold">{m.totals.kcal}</p><p className="text-[10px] text-gray-400">kcal · {Math.round(m.totals.protein)} g P</p></div>
      </div>
      <div className="p-4 pt-3">
        <ItemsList o={m} />
        <div className="mt-3 flex gap-2">
          {canLog && (logged
            ? <span className="btn-soft flex-1 !py-2 text-sm"><Check size={16} /> Logged</span>
            : <button className="btn-primary flex-1 !py-2 text-sm" disabled={busy} onClick={() => log(m)}><Check size={16} /> I ate this</button>)}
          <button className="btn-soft !py-2 text-sm" onClick={() => setOpen(!open)} aria-expanded={open}>
            <Repeat size={15} /> Alternatives <ChevronDown size={15} className={`transition ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
        {open && (
          <div className="mt-3 space-y-3">
            {m.alternatives.map((a, i) => (
              <div key={a.template_id} className="rounded-2xl bg-gray-50 p-3">
                <div className="mb-1 flex items-baseline justify-between"><p className="font-bold">{a.title}</p><p className="text-sm"><b>{a.totals.kcal}</b> kcal</p></div>
                <ItemsList o={a} />
                <div className="mt-2 flex gap-2">
                  <button className="btn-ghost flex-1 !py-1.5 text-sm" onClick={() => { onSwap(i); setOpen(false); }}>Use in plan</button>
                  {canLog && <button className="btn-soft flex-1 !py-1.5 text-sm" disabled={busy} onClick={() => log(a)}>Ate this instead</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

interface CoachReply { tip: string; ideas: { title: string; portion: string; kcal: number; protein: number; why: string }[] }

function SuggestTab() {
  const app = useApp();
  const { targets, profile, meals, recentMeals, status, totals } = app;
  const [coach, setCoach] = useState<CoachReply | null>(null);
  const [coachBusy, setCoachBusy] = useState(false);
  const [nonce, setNonce] = useState(0);
  const s = useMemo(() => (targets && profile ? suggestFood({
    now: new Date(), seed: String(nonce), targets, profile, todayMeals: meals,
    recentFoodIds: recentMeals.flatMap((m) => m.items.map((i) => i.food_id ?? "")).filter(Boolean),
  }) : null), [targets, profile, meals, recentMeals, nonce]);
  if (!s || !targets || !profile) return null;

  async function askCoach() {
    setCoachBusy(true);
    try {
      const token = await app.repo.accessToken();
      const res = await fetch("/api/coach", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          remaining_kcal: s!.remainingKcal, remaining_protein_g: s!.remainingProtein, next_meal: MEAL_LABEL[s!.meal_type], diet: profile!.diet_type,
          allergies: profile!.allergies, conditions: profile!.medical_conditions, eaten_today: meals.map((m) => m.title), daily_target_kcal: targets!.calories,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setCoach(j);
    } catch (e) { app.toast({ text: e instanceof Error ? e.message : "Coach unavailable", tone: "warn" }); }
    setCoachBusy(false);
  }

  async function log(o: PlannedOption) {
    await app.addMeal({
      meal_type: s!.meal_type, source: "suggestion", title: o.title,
      items: o.items.map((i) => ({ name: i.name, food_id: i.food_id, qty: i.qty, unit: i.portion, grams: i.grams, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat, fibre: i.fibre })),
      ...o.totals,
    });
    app.toast({ text: `Logged ${o.title}`, emoji: "✅", tone: "good" });
  }

  return (
    <>
      <section className="card p-5">
        <div className="flex items-center gap-4">
          <Ring value={Math.max(0, s.remainingKcal)} max={targets.calories} size={96} stroke={10} color="#8b5cf6" track="#ede9fe">
            <div><p className="text-lg font-extrabold leading-none">{Math.max(0, s.remainingKcal)}</p><p className="text-[10px] text-gray-500">kcal left</p></div>
          </Ring>
          <div className="flex-1 text-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-protein">{MEAL_EMOJI[s.meal_type]} Next: {MEAL_LABEL[s.meal_type]}</p>
            <p className="mt-1 text-gray-700">{s.message}</p>
            <p className="mt-1 text-xs text-gray-500">Eaten {totals.kcal} kcal · {totals.protein} g protein so far</p>
          </div>
        </div>
      </section>
      {s.options.map((o) => (
        <section key={o.template_id} className="card p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="font-extrabold">{o.title}</h3>
            <p className="text-sm"><b>{o.totals.kcal}</b> kcal · <span className="text-protein">{Math.round(o.totals.protein)} g P</span></p>
          </div>
          <ItemsList o={o} />
          <button className="btn-soft mt-3 w-full !py-2 text-sm" onClick={() => log(o)}><Check size={16} /> I'll have this – log it</button>
        </section>
      ))}
      <button className="btn-ghost w-full text-sm" onClick={() => setNonce(nonce + 1)}><RefreshCw size={15} /> Refresh ideas</button>
      {status.ai && (
        <section className="card p-4">
          {!coach ? (
            <button className="btn w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white" onClick={askCoach} disabled={coachBusy}>
              <Sparkles size={18} /> {coachBusy ? "Thinking…" : "Ask the AI coach for more ideas"}
            </button>
          ) : (
            <div>
              <p className="font-bold text-protein"><Sparkles className="mr-1 inline" size={16} />Coach says</p>
              <p className="mt-1 text-sm text-gray-700">{coach.tip}</p>
              <ul className="mt-3 space-y-2">{coach.ideas.map((i) => (
                <li key={i.title} className="rounded-2xl bg-violet-50 p-3 text-sm"><b>{i.title}</b> – {i.portion} <span className="text-gray-500">(~{i.kcal} kcal, {i.protein} g P)</span><p className="text-xs text-gray-600">{i.why}</p></li>
              ))}</ul>
              <p className="mt-2 text-[11px] text-gray-400">AI ideas are estimates. Use Snap or Search to log what you actually eat.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
