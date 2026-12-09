"use client";
import type { ActivityLevel, DietType, MealType, Profile, Sex } from "@/lib/types";
import { MEAL_LABEL, MEAL_TYPES } from "@/lib/types";
import { ACTIVITY_LABEL, ALLERGENS, CONDITIONS, minHealthyWeight, suggestedTarget } from "@/lib/nutrition";
import { PANTRY } from "@/lib/planner";

export type Draft = Profile;
type SetDraft = (patch: Partial<Draft>) => void;

function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function Chips({ options, value, onChange }: { options: readonly { key: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button type="button" key={o.key} className={value.includes(o.key) ? "chip-on" : "chip-off"} onClick={() => onChange(toggle(value, o.key))} aria-pressed={value.includes(o.key)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Seg<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button type="button" key={o.key} onClick={() => onChange(o.key)} className={value === o.key ? "chip-on" : "chip-off"} aria-pressed={value === o.key}>{o.label}</button>
      ))}
    </div>
  );
}

const numOrNull = (v: string) => (v === "" ? null : Number(v));

export function BasicsSection({ d, set }: { d: Draft; set: SetDraft }) {
  const minW = d.height_cm ? minHealthyWeight(Number(d.height_cm)) : null;
  const sugg = d.sex && d.height_cm && d.start_weight_kg ? suggestedTarget(d.sex, Number(d.height_cm), Number(d.start_weight_kg)) : null;
  const tooLow = minW !== null && d.target_weight_kg !== null && Number(d.target_weight_kg) < minW;
  return (
    <div className="space-y-4">
      <label className="block"><span className="label">Name</span>
        <input className="input" value={d.display_name} onChange={(e) => set({ display_name: e.target.value })} /></label>
      <div><span className="label">Sex</span>
        <Seg<Sex> options={[{ key: "male", label: "👨 Male" }, { key: "female", label: "👩 Female" }]} value={d.sex} onChange={(sex) => set({ sex })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="label">Age</span>
          <input className="input" type="number" inputMode="numeric" min={18} max={100} value={d.age ?? ""} onChange={(e) => set({ age: numOrNull(e.target.value) })} placeholder="years" /></label>
        <label className="block"><span className="label">Height (cm)</span>
          <input className="input" type="number" inputMode="decimal" min={120} max={230} value={d.height_cm ?? ""} onChange={(e) => set({ height_cm: numOrNull(e.target.value) })} /></label>
        <label className="block"><span className="label">Current weight (kg)</span>
          <input className="input" type="number" inputMode="decimal" step="0.1" min={30} max={300} value={d.start_weight_kg ?? ""} onChange={(e) => set({ start_weight_kg: numOrNull(e.target.value) })} /></label>
        <label className="block"><span className="label">Target weight (kg)</span>
          <input className={`input ${tooLow ? "border-rose-400" : ""}`} type="number" inputMode="decimal" step="0.1" min={30} max={300} value={d.target_weight_kg ?? ""} onChange={(e) => set({ target_weight_kg: numOrNull(e.target.value) })} /></label>
      </div>
      {d.age !== null && d.age < 18 && <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-800">FitFam is designed for adults (18+). Children and teens need a paediatrician-guided plan.</p>}
      {tooLow && <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-800">That target is below a healthy BMI for your height. Please choose at least {minW} kg.</p>}
      {sugg && (
        <p className="rounded-2xl bg-leaf-50 p-3 text-sm text-leaf-800">
          💡 A great first milestone is <b>{sugg} kg</b> (about 10% of your weight). Losing even 5–10% improves blood sugar, BP and joint pain.
          {" "}<button type="button" className="font-bold underline" onClick={() => set({ target_weight_kg: sugg })}>Use {sugg} kg</button>
        </p>
      )}
    </div>
  );
}

export function LifestyleSection({ d, set }: { d: Draft; set: SetDraft }) {
  return (
    <div className="space-y-5">
      <div><span className="label">Daily activity</span>
        <div className="space-y-2">
          {(Object.keys(ACTIVITY_LABEL) as ActivityLevel[]).map((k) => (
            <button type="button" key={k} onClick={() => set({ activity_level: k })}
              className={`w-full rounded-2xl border p-3 text-left text-sm transition ${d.activity_level === k ? "border-leaf-600 bg-leaf-50 font-semibold" : "border-gray-200 bg-white"}`}>
              {ACTIVITY_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
      <div><span className="label">Exercise you enjoy</span>
        <Chips options={[{ key: "walk", label: "🚶 Walking" }, { key: "yoga", label: "🧘 Yoga" }, { key: "strength", label: "🏋️ Gym" }, { key: "cycling", label: "🚴 Cycling" }, { key: "dance", label: "💃 Dance" }, { key: "swimming", label: "🏊 Swimming" }, { key: "sport", label: "🏸 Sports" }, { key: "home", label: "🏠 Home workouts" }]}
          value={d.exercise_prefs} onChange={(exercise_prefs) => set({ exercise_prefs })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="label">⏰ Wake-up</span>
          <input className="input" type="time" value={d.wake_time} onChange={(e) => set({ wake_time: e.target.value })} /></label>
        <label className="block"><span className="label">😴 Bedtime</span>
          <input className="input" type="time" value={d.sleep_time} onChange={(e) => set({ sleep_time: e.target.value })} /></label>
      </div>
      <div><span className="label">Meal timings</span>
        <div className="grid grid-cols-2 gap-3">
          {MEAL_TYPES.map((m: MealType) => (
            <label key={m} className="block"><span className="text-xs font-semibold text-gray-500">{MEAL_LABEL[m]}</span>
              <input className="input" type="time" value={d.meal_times[m]} onChange={(e) => set({ meal_times: { ...d.meal_times, [m]: e.target.value } })} /></label>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HealthSection({ d, set }: { d: Draft; set: SetDraft }) {
  return (
    <div className="space-y-5">
      <div><span className="label">Food preference</span>
        <Seg<DietType> options={[{ key: "veg", label: "🥦 Vegetarian" }, { key: "egg", label: "🥚 Veg + egg" }, { key: "nonveg", label: "🍗 Non-veg" }]} value={d.diet_type} onChange={(diet_type) => set({ diet_type })} /></div>
      <div><span className="label">Health conditions</span>
        <Chips options={CONDITIONS} value={d.medical_conditions} onChange={(medical_conditions) => set({ medical_conditions })} />
        <p className="mt-2 text-xs text-gray-500">Used only to keep your plan safe. Stored privately in your own account.</p></div>
      <label className="block"><span className="label">Medicines you take regularly</span>
        <input className="input" value={d.medications ?? ""} onChange={(e) => set({ medications: e.target.value || null })} placeholder="e.g. metformin, thyronorm (optional)" /></label>
      <div><span className="label">Food allergies</span>
        <Chips options={ALLERGENS} value={d.allergies} onChange={(allergies) => set({ allergies })} /></div>
      <label className="block"><span className="label">Other restrictions</span>
        <input className="input" value={d.restrictions ?? ""} onChange={(e) => set({ restrictions: e.target.value || null })} placeholder="e.g. no onion-garlic on Tuesdays (optional)" /></label>
      <div><span className="label">Ingredients usually at home</span>
        <Chips options={PANTRY} value={d.pantry} onChange={(pantry) => set({ pantry })} />
        <p className="mt-2 text-xs text-gray-500">Plans prefer meals you can cook with these. Leave empty to see everything.</p></div>
    </div>
  );
}

export function validateDraft(d: Draft): string | null {
  if (!d.display_name.trim()) return "Please enter your name.";
  if (!d.sex) return "Please choose sex (needed for calorie maths).";
  if (!d.age || d.age < 18 || d.age > 100) return "Please enter an age between 18 and 100.";
  if (!d.height_cm || d.height_cm < 120 || d.height_cm > 230) return "Please enter height in cm (120–230).";
  if (!d.start_weight_kg || d.start_weight_kg < 30 || d.start_weight_kg > 300) return "Please enter your current weight in kg.";
  if (!d.target_weight_kg) return "Please enter a target weight.";
  if (d.target_weight_kg < minHealthyWeight(Number(d.height_cm))) return "Target weight is below a healthy BMI for your height.";
  return null;
}
