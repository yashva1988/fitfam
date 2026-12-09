"use client";
import { useMemo, useState } from "react";
import { Trash2, RefreshCw, Plus, Search } from "lucide-react";
import { Food, FOOD_BY_ID, FOODS, portionLabel, searchFoods, CAT_LABEL, FoodCat } from "@/lib/foods";
import type { CustomFood, MealItem } from "@/lib/types";
import { Sheet, Stepper } from "./ui";
import { useApp } from "./AppProvider";

/** A plate line. `per` = nutrition for qty 1. */
export interface PlateItem {
  key: string; food_id: string | null; name: string; emoji: string; qty: number; step: number; unit: string; units: string;
  per: { kcal: number; protein: number; carbs: number; fat: number; fibre: number; grams: number | null };
  confidence?: number; detected_as?: string;
}

export function customToFood(c: CustomFood): Food {
  return {
    id: `custom:${c.id}`, name: c.name, cat: "extra", emoji: "⭐", unit: c.serving_label, units: c.serving_label, grams: c.serving_g ?? 0,
    kcal: c.kcal, p: c.protein, c: c.carbs, f: c.fat, fib: c.fibre, diet: "veg", state: c.state, step: 0.5, allergens: [], aliases: [],
  };
}

let k = 0;
export function plateFromFood(f: Food, qty = 1): PlateItem {
  return {
    key: `p${++k}`, food_id: f.id, name: f.name, emoji: f.emoji, qty, step: f.step, unit: f.unit, units: f.units,
    per: { kcal: f.kcal, protein: f.p, carbs: f.c, fat: f.f, fibre: f.fib, grams: f.grams },
  };
}
export function plateFromMealItem(i: MealItem & { detected_as?: string }): PlateItem {
  const f = i.food_id ? FOOD_BY_ID[i.food_id] : undefined;
  if (f) return { ...plateFromFood(f, i.qty), confidence: i.confidence, detected_as: i.detected_as };
  const q = i.qty || 1;
  return {
    key: `p${++k}`, food_id: null, name: i.name, emoji: "🍽️", qty: q, step: 0.25, unit: i.unit, units: i.unit,
    per: { kcal: i.kcal / q, protein: i.protein / q, carbs: i.carbs / q, fat: i.fat / q, fibre: i.fibre / q, grams: i.grams ? i.grams / q : null },
    confidence: i.confidence, detected_as: i.detected_as,
  };
}

export function lineNutrition(p: PlateItem) {
  const r = (n: number) => Math.round(n * p.qty * 10) / 10;
  return { kcal: Math.round(p.per.kcal * p.qty), protein: r(p.per.protein), carbs: r(p.per.carbs), fat: r(p.per.fat), fibre: r(p.per.fibre), grams: p.per.grams ? Math.round(p.per.grams * p.qty) : null };
}
export function plateToMealItems(items: PlateItem[]): MealItem[] {
  return items.map((p) => {
    const n = lineNutrition(p);
    return { name: p.name, food_id: p.food_id, qty: p.qty, unit: p.unit, grams: n.grams, kcal: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat, fibre: n.fibre, confidence: p.confidence };
  });
}
export function plateTotals(items: PlateItem[]) {
  const t = items.map(lineNutrition).reduce((a, n) => ({ kcal: a.kcal + n.kcal, protein: a.protein + n.protein, carbs: a.carbs + n.carbs, fat: a.fat + n.fat, fibre: a.fibre + n.fibre }), { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 });
  const r = (n: number) => Math.round(n * 10) / 10;
  return { kcal: Math.round(t.kcal), protein: r(t.protein), carbs: r(t.carbs), fat: r(t.fat), fibre: r(t.fibre) };
}

function portionText(p: PlateItem) {
  const f = p.food_id ? FOOD_BY_ID[p.food_id] : undefined;
  if (f) return portionLabel(f, p.qty);
  return p.qty === 1 ? p.unit : `${p.qty} × ${p.unit}`;
}

export function PlateEditor({ items, onChange, customFoods }: { items: PlateItem[]; onChange: (i: PlateItem[]) => void; customFoods: CustomFood[] }) {
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const update = (key: string, patch: Partial<PlateItem>) => onChange(items.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  return (
    <div>
      <ul className="space-y-2">
        {items.map((p) => {
          const n = lineNutrition(p);
          const low = p.confidence !== undefined && p.confidence < 0.5;
          return (
            <li key={p.key} className={`rounded-2xl p-3 ring-1 ${low ? "bg-amber-50 ring-amber-200" : "bg-gray-50 ring-black/5"}`}>
              <div className="flex items-start gap-3">
                <span className="text-2xl">{p.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-tight">{p.name}</p>
                  <p className="text-xs text-gray-500">{portionText(p)}{n.grams ? ` · ≈${n.grams} g` : ""}{p.detected_as && p.detected_as !== p.name ? ` · seen as “${p.detected_as}”` : ""}</p>
                  {low && <p className="mt-0.5 text-xs font-semibold text-amber-800">Not sure about this one – please check</p>}
                </div>
                <div className="text-right"><p className="font-extrabold">{n.kcal}</p><p className="text-[10px] text-gray-400">kcal</p></div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <Stepper value={p.qty} step={p.step} min={p.step} max={30} onChange={(qty) => update(p.key, { qty })} />
                <span className="text-xs text-gray-500">P {n.protein} · C {n.carbs} · F {n.fat}</span>
                <div className="flex gap-1">
                  <button className="rounded-full p-2 text-gray-500 hover:bg-white" onClick={() => setSwapFor(p.key)} aria-label={`Change ${p.name}`}><RefreshCw size={16} /></button>
                  <button className="rounded-full p-2 text-gray-500 hover:bg-white hover:text-chili" onClick={() => onChange(items.filter((i) => i.key !== p.key))} aria-label={`Remove ${p.name}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn-soft mt-3 w-full" onClick={() => setAdding(true)}><Plus size={16} /> Add another item</button>
      <FoodPicker open={adding} customFoods={customFoods} onClose={() => setAdding(false)} onPick={(f) => { onChange([...items, plateFromFood(f)]); setAdding(false); }} />
      <FoodPicker open={!!swapFor} customFoods={customFoods} title="Change to…" onClose={() => setSwapFor(null)}
        onPick={(f) => { onChange(items.map((i) => (i.key === swapFor ? { ...plateFromFood(f, 1), key: i.key } : i))); setSwapFor(null); }} />
    </div>
  );
}

export function FoodSearch({ onPick, customFoods, autoFocus }: { onPick: (f: Food) => void; customFoods: CustomFood[]; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<FoodCat | "all">("all");
  const pool = useMemo(() => [...customFoods.map(customToFood), ...FOODS], [customFoods]);
  const results = useMemo(() => {
    const base = cat === "all" ? pool : pool.filter((f) => f.cat === cat);
    return q ? searchFoods(q, 30, base) : base.slice(0, 40);
  }, [q, cat, pool]);
  const cats = Object.keys(CAT_LABEL) as FoodCat[];
  return (
    <div>
      <div className="relative">
        <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
        <input className="input pl-11" placeholder="Search idli, sambar, மீன்…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} aria-label="Search foods" />
      </div>
      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
        <button className={cat === "all" ? "chip-on shrink-0" : "chip-off shrink-0"} onClick={() => setCat("all")}>All</button>
        {cats.map((c) => <button key={c} className={cat === c ? "chip-on shrink-0" : "chip-off shrink-0"} onClick={() => setCat(c)}>{CAT_LABEL[c]}</button>)}
      </div>
      <ul className="mt-2 divide-y divide-gray-100">
        {results.map((f) => (
          <li key={f.id}>
            <button className="flex w-full items-center gap-3 py-2.5 text-left active:bg-gray-50" onClick={() => onPick(f)}>
              <span className="text-2xl">{f.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{f.name}{f.tamil ? <span className="ml-1 text-xs font-normal text-gray-400">{f.tamil}</span> : null}</span>
                <span className="block text-xs text-gray-500">{f.unit}{f.grams ? ` · ${f.grams} g` : ""} · {f.state === "raw" ? "raw" : "cooked"}{f.note ? ` · ${f.note}` : ""}</span>
              </span>
              <span className="text-right text-sm"><b>{f.kcal}</b> <span className="text-xs text-gray-400">kcal</span><span className="block text-[11px] text-protein">{f.p} g protein</span></span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 text-center text-sm text-gray-500">No match. Add it as a custom food below.</li>}
      </ul>
    </div>
  );
}

function FoodPicker({ open, onClose, onPick, customFoods, title = "Add food" }: { open: boolean; onClose: () => void; onPick: (f: Food) => void; customFoods: CustomFood[]; title?: string }) {
  return <Sheet open={open} onClose={onClose} title={title}><FoodSearch onPick={onPick} customFoods={customFoods} /></Sheet>;
}

export function CustomFoodForm({ onSaved }: { onSaved: (f: CustomFood) => void }) {
  const { repo, toast } = useApp();
  const [f, setF] = useState({ name: "", serving_label: "1 serving", serving_g: "", kcal: "", protein: "", carbs: "", fat: "", fibre: "", state: "cooked" as "raw" | "cooked" });
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !f.kcal) return toast({ text: "Name and calories are required", tone: "warn" });
    const saved = await repo.addCustomFood({
      name: f.name.trim(), serving_label: f.serving_label || "1 serving", serving_g: f.serving_g ? Number(f.serving_g) : null,
      kcal: Number(f.kcal), protein: Number(f.protein || 0), carbs: Number(f.carbs || 0), fat: Number(f.fat || 0), fibre: Number(f.fibre || 0), state: f.state,
    });
    toast({ text: `${saved.name} saved to your foods`, emoji: "⭐", tone: "good" });
    onSaved(saved);
  }
  const numField = (key: "serving_g" | "kcal" | "protein" | "carbs" | "fat" | "fibre", label: string) => (
    <label><span className="label">{label}</span><input className="input" type="number" inputMode="decimal" step="0.1" min={0} value={f[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block"><span className="label">Food name</span><input className="input" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Amma's keerai vadai" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label><span className="label">Serving</span><input className="input" value={f.serving_label} onChange={(e) => set({ serving_label: e.target.value })} /></label>
        {numField("serving_g", "Grams per serving")}
        {numField("kcal", "Calories (kcal)")}
        {numField("protein", "Protein (g)")}
        {numField("carbs", "Carbs (g)")}
        {numField("fat", "Fat (g)")}
        {numField("fibre", "Fibre (g)")}
        <div><span className="label">Measured</span>
          <div className="flex gap-2">{(["cooked", "raw"] as const).map((s) => <button type="button" key={s} onClick={() => set({ state: s })} className={f.state === s ? "chip-on" : "chip-off"}>{s}</button>)}</div>
        </div>
      </div>
      <p className="text-xs text-gray-500">Tip: check the pack's nutrition label (per serving), or weigh raw ingredients before cooking.</p>
      <button className="btn-primary w-full">Save food</button>
    </form>
  );
}

/** Honest calorie range for the plate as edited (uncertainty grows as confidence falls). */
export function plateRange(items: PlateItem[]) {
  let lo = 0, hi = 0;
  for (const p of items) {
    const k = lineNutrition(p).kcal;
    const u = p.confidence === undefined ? 0.1 : 0.15 + (1 - p.confidence) * 0.35;
    lo += k * (1 - u); hi += k * (1 + u);
  }
  return { low: Math.round(lo / 10) * 10, high: Math.round(hi / 10) * 10 };
}
