"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { BasicsSection, Draft, HealthSection, LifestyleSection, validateDraft } from "@/components/ProfileSections";
import { SafetyCard, Splash, Toasts } from "@/components/ui";
import { blankProfile } from "@/lib/repo";
import { computeTargets, PACE_LABEL, projectWeeks, safetyAdvice } from "@/lib/nutrition";
import { defaultReminders } from "@/lib/reminders";
import { dayStr } from "@/lib/dates";
import type { Pace } from "@/lib/types";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

const STEPS = ["About you", "Your day", "Food & health", "Your plan"];

const PRESETS = [
  { label: "I'm Yashvanth", patch: { display_name: "Yashvanth", sex: "male" as const, height_cm: 173, start_weight_kg: 130 } },
  { label: "I'm Keerthana", patch: { display_name: "Keerthana", sex: "female" as const, height_cm: 165, start_weight_kg: 80 } },
];

export default function Onboarding() {
  const { ready, user, profile, repo, setProfile, setReminders, saveWeight, toast } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (profile?.onboarded) router.replace("/home");
    else if (!d) setD({ ...blankProfile(user.id, "Friend"), ...(profile ?? {}), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata" });
  }, [ready, user, profile, d, router]);

  const set = (patch: Partial<Draft>) => setD((x) => (x ? { ...x, ...patch } : x));

  const targets = useMemo(() => {
    if (!d || validateDraft(d)) return null;
    return computeTargets({ sex: d.sex!, age: d.age!, heightCm: Number(d.height_cm), weightKg: Number(d.start_weight_kg), activity: d.activity_level, pace: d.pace, conditions: d.medical_conditions });
  }, [d]);

  if (!d) return <Splash />;

  function next() {
    if (step === 0) {
      const err = validateDraft(d!);
      if (err) return toast({ text: err, tone: "warn", emoji: "✋" });
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function finish() {
    if (!d) return;
    const err = validateDraft(d);
    if (err) return toast({ text: err, tone: "warn" });
    setBusy(true);
    try {
      const saved = await repo.updateProfile({ ...d, onboarded: true });
      const existing = await repo.listReminders();
      if (!existing.length) {
        const created = [];
        for (const r of defaultReminders(saved)) created.push(await repo.upsertReminder(r));
        setReminders(created);
      }
      await saveWeight(dayStr(), Number(d.start_weight_kg));
      setProfile(saved);
      toast({ text: `Welcome, ${saved.display_name}! Your plan is ready.`, emoji: "🎉", tone: "good" });
      router.replace("/home");
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Could not save", tone: "warn" });
    }
    setBusy(false);
  }

  const bmiVal = targets?.bmi ?? 0;
  const weeks = targets && d.target_weight_kg ? projectWeeks(Number(d.start_weight_kg), Number(d.target_weight_kg), targets.weeklyLossKg) : 0;

  return (
    <div className="mx-auto max-w-lg px-5 pb-32">
      <Toasts />
      <div className="safe-top sticky top-0 z-10 -mx-5 bg-[#fbfaf6]/90 px-5 pb-3 backdrop-blur">
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm font-bold text-leaf-700">Step {step + 1} of {STEPS.length}</p>
          <p className="text-sm text-gray-500">{STEPS[step]}</p>
        </div>
        <div className="mt-2 flex gap-1.5">{STEPS.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full transition ${i <= step ? "bg-leaf-600" : "bg-gray-200"}`} />)}</div>
      </div>

      <div key={step} className="animate-rise">
        {step === 0 && (
          <>
            <h1 className="h-title mt-4">Vanakkam! 👋</h1>
            <p className="muted mb-4">Let's set up your personal South Indian plan. It takes 2 minutes.</p>
            <div className="mb-4 flex gap-2">
              {PRESETS.map((p) => <button key={p.label} type="button" className="chip-off" onClick={() => set(p.patch)}>{p.label}</button>)}
            </div>
            <div className="card p-5"><BasicsSection d={d} set={set} /></div>
          </>
        )}
        {step === 1 && (<><h1 className="h-title mt-4">Your daily rhythm ⏰</h1><p className="muted mb-4">We'll time meal and water reminders around your day.</p><div className="card p-5"><LifestyleSection d={d} set={set} /></div></>)}
        {step === 2 && (<><h1 className="h-title mt-4">Food & health 🍛</h1><p className="muted mb-4">So every suggestion is safe and something you'll enjoy.</p><div className="card p-5"><HealthSection d={d} set={set} /></div></>)}
        {step === 3 && targets && (
          <>
            <h1 className="h-title mt-4">Your plan, {d.display_name} ✨</h1>
            <p className="muted mb-4">Based on your body, activity and health – not a crash diet.</p>
            <div className="card mb-4 grid grid-cols-2 gap-3 p-5 text-center">
              <Stat label="BMI" value={String(targets.bmi)} sub={targets.bmiBand.label} color={targets.bmiBand.color} />
              <Stat label="Daily calories" value={`${targets.calories}`} sub={`maintenance ≈ ${targets.tdee}`} color="#f97316" />
              <Stat label="Protein" value={`${targets.protein} g`} sub="per day" color="#8b5cf6" />
              <Stat label="Water" value={`${(targets.waterMl / 1000).toFixed(1)} L`} sub="per day" color="#0ea5e9" />
            </div>
            <div className="card mb-4 p-5">
              <span className="label">Pace</span>
              <div className="space-y-2">
                {(Object.keys(PACE_LABEL) as Pace[]).map((p) => (
                  <button type="button" key={p} onClick={() => set({ pace: p })} className={`w-full rounded-2xl border p-3 text-left text-sm ${d.pace === p ? "border-leaf-600 bg-leaf-50 font-semibold" : "border-gray-200"}`}>{PACE_LABEL[p]}</button>
                ))}
              </div>
              {weeks > 0 && (
                <p className="mt-3 text-sm text-gray-600">At ~{targets.weeklyLossKg} kg/week you could reach <b>{d.target_weight_kg} kg</b> in about <b>{weeks} weeks</b>. Real progress zig-zags – that's normal.</p>
              )}
            </div>
            <div className="space-y-3">
              {safetyAdvice(d, bmiVal).map((a) => <SafetyCard key={a.title} advice={a} />)}
              {targets.notes.map((n) => <p key={n} className="rounded-2xl bg-white p-3 text-sm text-gray-600 ring-1 ring-black/5">ℹ️ {n}</p>)}
            </div>
          </>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/90 px-5 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg gap-3">
          {step > 0 && <button className="btn-soft" onClick={() => setStep(step - 1)} aria-label="Back"><ArrowLeft size={18} /></button>}
          {step < STEPS.length - 1
            ? <button className="btn-primary flex-1" onClick={next}>Continue <ArrowRight size={18} /></button>
            : <button className="btn-primary flex-1" onClick={finish} disabled={busy}><Check size={18} /> {busy ? "Saving…" : "Start my journey"}</button>}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-3">
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className="text-2xl font-extrabold" style={{ color }}>{value}</p>
      <p className="text-xs text-gray-500">{sub}</p>
    </div>
  );
}
