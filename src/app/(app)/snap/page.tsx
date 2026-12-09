"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, ImageUp, Sparkles, Check, RotateCcw, Search, Star } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header, Sheet, Spinner } from "@/components/ui";
import { CustomFoodForm, FoodSearch, PlateEditor, PlateItem, plateFromFood, plateFromMealItem, plateToMealItems, plateTotals, customToFood, plateRange } from "@/components/Plate";
import { resizeImage } from "@/lib/image";
import { currentMealType } from "@/lib/planner";
import { MEAL_EMOJI, MEAL_LABEL, MEAL_TYPES, MealType, CustomFood } from "@/lib/types";
import type { AnalysisResult } from "@/lib/analysis";

export default function SnapPage() {
  return <Suspense><Snap /></Suspense>;
}

function Snap() {
  const app = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<"photo" | "search">(params.get("tab") === "search" ? "search" : "photo");
  const [mealType, setMealType] = useState<MealType>(() => (params.get("meal") as MealType) || currentMealType(new Date(), app.profile!.meal_times, app.meals.map((m) => m.meal_type)));
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [items, setItems] = useState<PlateItem[]>([]);
  const [error, setError] = useState("");
  const [customFoods, setCustomFoods] = useState<CustomFood[]>([]);
  const [customOpen, setCustomOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const camRef = useRef<HTMLInputElement>(null);
  const upRef = useRef<HTMLInputElement>(null);

  useEffect(() => { app.repo.listCustomFoods().then(setCustomFoods).catch(() => {}); }, [app.repo]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(""); setResult(null); setItems([]);
    try {
      const dataUrl = await resizeImage(file);
      setPhoto(dataUrl);
      await analyse(dataUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read the photo"); }
  }

  async function analyse(dataUrl: string) {
    setBusy(true); setError("");
    try {
      const token = await app.repo.accessToken();
      const res = await fetch("/api/analyze-meal", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image: dataUrl, hint }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Analysis failed");
      const r = j as AnalysisResult;
      setResult(r);
      if (!r.is_food) setError("I couldn't spot any food in this photo. Try another angle, or search manually.");
      setItems(r.items.map(plateFromMealItem));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    }
    setBusy(false);
  }

  async function save(source: "photo" | "manual") {
    if (!items.length) return;
    setSaving(true);
    const t = plateTotals(items);
    const mealItems = plateToMealItems(items);
    const range = plateRange(items);
    try {
      await app.addMeal({
        meal_type: mealType, source, title: items.slice(0, 3).map((i) => i.name).join(", ") + (items.length > 3 ? ` +${items.length - 3}` : ""),
        items: mealItems, ...t,
        kcal_low: source === "photo" ? range.low : null,
        kcal_high: source === "photo" ? range.high : null,
        confidence: source === "photo" && result ? result.confidence : null,
      });
      app.toast({ text: `${MEAL_LABEL[mealType]} saved · ${t.kcal} kcal`, emoji: "✅", tone: "good" });
      router.push("/home");
    } catch { /* toast already shown */ }
    setSaving(false);
  }

  const totals = plateTotals(items);
  const confColor = result?.confidence === "high" ? "bg-leaf-100 text-leaf-800" : result?.confidence === "medium" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800";

  return (
    <div className="space-y-4">
      <Header title="Snap your meal 📸" subtitle="Photo or search – then confirm before saving" />

      <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm font-bold shadow-sm ring-1 ring-black/5">
        <button onClick={() => setTab("photo")} className={`rounded-full py-2.5 ${tab === "photo" ? "bg-sambar text-white" : "text-gray-500"}`}><Camera className="mr-1 inline" size={16} />Photo</button>
        <button onClick={() => setTab("search")} className={`rounded-full py-2.5 ${tab === "search" ? "bg-leaf-600 text-white" : "text-gray-500"}`}><Search className="mr-1 inline" size={16} />Search</button>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Meal">
        {MEAL_TYPES.map((m) => (
          <button key={m} role="radio" aria-checked={mealType === m} onClick={() => setMealType(m)} className={`${mealType === m ? "chip-on" : "chip-off"} shrink-0`}>{MEAL_EMOJI[m]} {MEAL_LABEL[m]}</button>
        ))}
      </div>

      {tab === "photo" && (
        <>
          {!photo && (
            <section className="card p-5">
              {!app.status.ai && (
                <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">AI photo recognition isn't switched on yet (the server needs a free Gemini key – see README). You can still <button className="font-bold underline" onClick={() => setTab("search")}>search & add food</button>.</p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => camRef.current?.click()} className="flex flex-col items-center gap-2 rounded-3xl bg-gradient-to-br from-orange-400 to-rose-500 p-6 text-white shadow-lg shadow-orange-500/30 active:scale-95">
                  <Camera size={36} /><span className="font-bold">Take photo</span>
                </button>
                <button onClick={() => upRef.current?.click()} className="flex flex-col items-center gap-2 rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-500 p-6 text-white shadow-lg shadow-sky-500/30 active:scale-95">
                  <ImageUp size={36} /><span className="font-bold">Upload photo</span>
                </button>
              </div>
              <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              <input ref={upRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              <label className="mt-4 block"><span className="label">Anything I should know? (optional)</span>
                <input className="input" value={hint} onChange={(e) => setHint(e.target.value)} placeholder="e.g. made with 2 tsp oil, sharing with Keerthana" /></label>
              <ul className="mt-4 space-y-1 text-xs text-gray-500">
                <li>📐 Shoot from above in good light, with the full plate visible.</li>
                <li>🥄 Keep a spoon or your hand in frame for size.</li>
                <li>🔒 Photos are resized on your phone and are not stored.</li>
              </ul>
            </section>
          )}

          {photo && (
            <section className="card overflow-hidden">
              <div className="relative">
                <img src={photo} alt="Your meal" className="max-h-72 w-full object-cover" />
                {busy && <div className="absolute inset-0 grid place-items-center bg-white/70 backdrop-blur-sm"><Spinner label="Recognising your food…" /></div>}
              </div>
              <div className="p-4">
                {error && <p className="mb-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
                {result && result.is_food && (
                  <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${confColor}`}>{result.confidence} confidence</span>
                      <span className="text-sm text-gray-600">Estimated <b>{plateRange(items).low}–{plateRange(items).high} kcal</b></span>
                    </div>
                    {result.notes && <p className="mb-3 text-sm text-gray-600"><Sparkles className="mr-1 inline text-protein" size={14} />{result.notes}</p>}
                  </>
                )}
                <div className="flex gap-2">
                  <button className="btn-ghost flex-1 text-sm" onClick={() => { setPhoto(null); setResult(null); setItems([]); setError(""); }}><RotateCcw size={16} /> New photo</button>
                  {error && photo && <button className="btn-soft flex-1 text-sm" onClick={() => analyse(photo)}>Try again</button>}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {tab === "search" && (
        <section className="card p-4">
          <FoodSearch customFoods={customFoods} onPick={(f) => { setItems((x) => [...x, plateFromFood(f)]); app.toast({ text: `Added ${f.name}`, emoji: f.emoji }); }} />
          <button className="btn-ghost mt-2 w-full text-sm" onClick={() => setCustomOpen(true)}><Star size={16} /> Create a custom food</button>
        </section>
      )}

      {items.length > 0 && (
        <section className="card p-4" aria-label="Your plate">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-extrabold">Your plate</h2>
            <p className="text-sm text-gray-500"><b className="text-xl text-gray-900">{totals.kcal}</b> kcal</p>
          </div>
          <PlateEditor items={items} onChange={setItems} customFoods={customFoods} />
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
            {[["Protein", totals.protein, "text-protein"], ["Carbs", totals.carbs, "text-turmeric"], ["Fat", totals.fat, "text-sambar"], ["Fibre", totals.fibre, "text-leaf-700"]].map(([l, v, c]) => (
              <div key={l as string} className="rounded-2xl bg-gray-50 p-2"><p className="text-gray-500">{l}</p><p className={`text-base font-extrabold ${c}`}>{v as number} g</p></div>
            ))}
          </div>
          {tab === "photo" && <p className="mt-3 text-xs text-gray-500">📏 Photo calories are estimates, not exact. Please check each item and portion before saving.</p>}
          <button className="btn-primary mt-4 w-full" disabled={saving} onClick={() => save(tab === "photo" && result ? "photo" : "manual")}>
            <Check size={18} /> {saving ? "Saving…" : `Confirm & save to ${MEAL_LABEL[mealType]}`}
          </button>
        </section>
      )}

      <Sheet open={customOpen} onClose={() => setCustomOpen(false)} title="Custom food">
        <CustomFoodForm onSaved={(f) => { setCustomFoods((x) => [...x, f]); setItems((x) => [...x, plateFromFood(customToFood(f))]); setCustomOpen(false); }} />
      </Sheet>
    </div>
  );
}
