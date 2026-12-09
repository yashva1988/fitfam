"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Download, LogOut, Pencil, Plus, Share, Smartphone, Trash2, ShieldCheck, RotateCcw, SquarePlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Header, SafetyCard, Sheet } from "@/components/ui";
import { BasicsSection, Draft, HealthSection, LifestyleSection, validateDraft } from "@/components/ProfileSections";
import { ACTIVITY_LABEL, CONDITIONS, PACE_LABEL, safetyAdvice } from "@/lib/nutrition";
import { defaultReminders, KIND_META, slotsForDay } from "@/lib/reminders";
import { enablePush, isIOS, isStandalone, pushSupported, showLocalNotification } from "@/lib/push";
import type { Pace, Reminder, ReminderKind } from "@/lib/types";
import { fmtTime } from "@/lib/dates";

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];

export default function ProfilePage() {
  const app = useApp();
  const router = useRouter();
  const { profile, targets, user } = app;
  const [edit, setEdit] = useState<null | "basics" | "lifestyle" | "health">(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delText, setDelText] = useState("");

  if (!profile || !targets) return null;

  function openEdit(s: "basics" | "lifestyle" | "health") { setDraft({ ...profile! }); setEdit(s); }
  async function saveDraft() {
    if (!draft) return;
    const err = validateDraft(draft);
    if (err) return app.toast({ text: err, tone: "warn" });
    try {
      const p = await app.repo.updateProfile(draft);
      app.setProfile(p);
      setEdit(null);
      app.toast({ text: "Profile updated – targets recalculated", emoji: "✅", tone: "good" });
    } catch (e) { app.toast({ text: (e as Error).message, tone: "warn" }); }
  }
  async function patch(p: Partial<Draft>) {
    try { app.setProfile(await app.repo.updateProfile(p)); } catch (e) { app.toast({ text: (e as Error).message, tone: "warn" }); }
  }
  async function exportData() {
    const data = await app.repo.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fitfam-${profile!.display_name.toLowerCase().replace(/\W+/g, "-")}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    app.toast({ text: "Your data was downloaded", emoji: "📦", tone: "good" });
  }
  async function deleteAccount() {
    try { await app.repo.deleteAccount(); await app.refresh(); router.replace("/login"); } catch (e) { app.toast({ text: (e as Error).message, tone: "warn" }); }
  }

  const conditions = CONDITIONS.filter((c) => profile.medical_conditions.includes(c.key)).map((c) => c.label);

  return (
    <div className="space-y-4">
      <Header title="Profile" subtitle={user?.email ?? undefined} right={
        <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-leaf-500 to-teal-500 text-xl font-extrabold text-white">{profile.display_name[0]?.toUpperCase()}</span>} />

      {app.repo.mode === "demo" && <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Demo mode – data is stored only in this browser.</p>}

      <section className="card p-4">
        <div className="flex items-center justify-between"><h2 className="font-extrabold">{profile.display_name}</h2><button className="text-sm font-semibold text-leaf-700" onClick={() => openEdit("basics")}><Pencil className="inline" size={14} /> Edit</button></div>
        <p className="mt-1 text-sm text-gray-600">{profile.sex === "male" ? "Male" : "Female"} · {profile.age} yrs · {profile.height_cm} cm · start {profile.start_weight_kg} kg → target {profile.target_weight_kg} kg</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
          <button className="rounded-2xl bg-gray-50 p-2 text-left" onClick={() => openEdit("basics")}><p className="text-[11px] text-gray-500">Body</p><p className="font-semibold">BMI {targets.bmi}</p></button>
          <button className="rounded-2xl bg-gray-50 p-2 text-left" onClick={() => openEdit("lifestyle")}><p className="text-[11px] text-gray-500">Day</p><p className="truncate font-semibold">{fmtTime(profile.wake_time)}–{fmtTime(profile.sleep_time)}</p></button>
          <button className="rounded-2xl bg-gray-50 p-2 text-left" onClick={() => openEdit("health")}><p className="text-[11px] text-gray-500">Food</p><p className="font-semibold capitalize">{profile.diet_type === "nonveg" ? "Non-veg" : profile.diet_type === "egg" ? "Veg + egg" : "Veg"}</p></button>
        </div>
        {(conditions.length > 0 || profile.allergies.length > 0) && <p className="mt-2 text-xs text-gray-500">{[...conditions, ...profile.allergies.map((a) => `no ${a.replace("_", " ")}`)].join(" · ")}</p>}
      </section>

      <section className="card p-4">
        <h2 className="font-extrabold">Daily targets 🎯</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <T l="Calories" v={`${targets.calories} kcal`} s={`maintenance ≈ ${targets.tdee}, BMR ${targets.bmr}`} />
          <T l="Protein" v={`${targets.protein} g`} s="1.2 g/kg adjusted weight" />
          <T l="Fibre" v={`${targets.fibre} g`} s="14 g per 1000 kcal" />
          <T l="Water" v={`${(targets.waterMl / 1000).toFixed(1)} L`} s={profile.water_target_ml ? "custom" : "auto"} />
          <T l="Carbs / Fat" v={`${targets.carbs} g / ${targets.fat} g`} s="for reference" />
          <T l="Expected pace" v={`~${targets.weeklyLossKg} kg/wk`} s={ACTIVITY_LABEL[profile.activity_level].split(" (")[0]} />
        </div>
        <div className="mt-4 space-y-3">
          <div><span className="label">Pace</span>
            <div className="flex flex-wrap gap-2">{(Object.keys(PACE_LABEL) as Pace[]).map((p) => <button key={p} className={profile.pace === p ? "chip-on" : "chip-off"} onClick={() => patch({ pace: p })}>{PACE_LABEL[p].split(" (")[0]}</button>)}</div></div>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Custom calories</span><input className="input" type="number" inputMode="numeric" placeholder="auto" defaultValue={profile.calorie_target_override ?? ""}
              onBlur={(e) => patch({ calorie_target_override: e.target.value ? Math.min(4500, Math.max(1000, Number(e.target.value))) : null })} /></label>
            <label><span className="label">Water goal (ml)</span><input className="input" type="number" inputMode="numeric" placeholder="auto" defaultValue={profile.water_target_ml ?? ""}
              onBlur={(e) => patch({ water_target_ml: e.target.value ? Math.min(5000, Math.max(1000, Number(e.target.value))) : null })} /></label>
          </div>
          <p className="text-xs text-gray-500">Custom calories can't go below the safety floor (1500 men / 1200 women). Ask your doctor before changing targets if you have a medical condition.</p>
        </div>
        <div className="mt-3 space-y-2">{targets.notes.map((n) => <p key={n} className="text-xs text-gray-600">ℹ️ {n}</p>)}</div>
      </section>

      <Reminders />
      <Notifications />
      <InstallGuide />

      <section className="space-y-3">
        {safetyAdvice(profile, targets.bmi).map((a) => <SafetyCard key={a.title} advice={a} />)}
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="font-extrabold"><ShieldCheck className="mr-1 inline" size={18} />Your data</h2>
        <p className="text-sm text-gray-600">Your records are private to your account (row-level security). Photos are analysed and never stored. AI keys stay on the server.</p>
        <label className="flex items-center justify-between rounded-2xl bg-gray-50 p-3 text-sm">
          <span>Share % progress with my family</span>
          <input type="checkbox" className="h-5 w-5 accent-leaf-600" checked={profile.share_progress} onChange={(e) => patch({ share_progress: e.target.checked })} />
        </label>
        <button className="btn-soft w-full" onClick={exportData}><Download size={16} /> Export all my data (JSON)</button>
        <button className="btn-ghost w-full" onClick={async () => { await app.repo.signOut(); await app.refresh(); router.replace("/login"); }}><LogOut size={16} /> Sign out</button>
        <button className="btn-ghost w-full text-chili" onClick={() => setDelOpen(true)}><Trash2 size={16} /> Delete account</button>
      </section>

      <p className="px-2 pb-4 text-center text-xs text-gray-400">FitFam AI gives general nutrition guidance and estimates – not medical advice. Food values are approximations based on Indian Food Composition Tables (IFCT 2017, NIN) and typical home recipes.</p>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === "basics" ? "About you" : edit === "lifestyle" ? "Your day" : "Food & health"}>
        {draft && (
          <>
            {edit === "basics" && <BasicsSection d={draft} set={(p) => setDraft({ ...draft, ...p })} />}
            {edit === "lifestyle" && <LifestyleSection d={draft} set={(p) => setDraft({ ...draft, ...p })} />}
            {edit === "health" && <HealthSection d={draft} set={(p) => setDraft({ ...draft, ...p })} />}
            <button className="btn-primary mt-5 w-full" onClick={saveDraft}>Save changes</button>
          </>
        )}
      </Sheet>

      <Sheet open={delOpen} onClose={() => setDelOpen(false)} title="Delete account?">
        <p className="text-sm text-gray-600">This permanently deletes your profile, meals, weights, water logs, plans and reminders. It can't be undone. Export your data first if you want a copy.</p>
        <label className="mt-4 block"><span className="label">Type DELETE to confirm</span><input className="input" value={delText} onChange={(e) => setDelText(e.target.value)} /></label>
        <button className="btn mt-4 w-full bg-chili text-white" disabled={delText !== "DELETE"} onClick={deleteAccount}>Delete forever</button>
      </Sheet>
    </div>
  );
}

function T({ l, v, s }: { l: string; v: string; s: string }) {
  return <div className="rounded-2xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">{l}</p><p className="font-extrabold">{v}</p><p className="text-[10px] text-gray-400">{s}</p></div>;
}

function Reminders() {
  const app = useApp();
  const { reminders, repo } = app;
  const [adding, setAdding] = useState(false);

  async function save(r: Reminder) {
    try {
      const saved = await repo.upsertReminder(r);
      app.setReminders(reminders.map((x) => (x.id === saved.id ? saved : x)));
    } catch (e) { app.toast({ text: (e as Error).message, tone: "warn" }); }
  }
  async function remove(id: string) {
    await repo.deleteReminder(id);
    app.setReminders(reminders.filter((r) => r.id !== id));
  }
  async function add(kind: ReminderKind) {
    const r = await repo.upsertReminder({ kind, label: KIND_META[kind].label, time: "12:00", days: [0, 1, 2, 3, 4, 5, 6], enabled: true, ...(kind === "water" ? { end_time: "20:00", interval_min: 120 } : {}) });
    app.setReminders([...reminders, r]);
    setAdding(false);
  }
  async function reset() {
    if (!confirm("Replace all reminders with the default schedule?")) return;
    for (const r of reminders) await repo.deleteReminder(r.id);
    const created: Reminder[] = [];
    for (const r of defaultReminders(app.profile!)) created.push(await repo.upsertReminder(r));
    app.setReminders(created);
  }
  const sorted = [...reminders].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <section className="card p-4" id="reminders">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold"><Bell className="mr-1 inline" size={18} />Reminders</h2>
        <button className="text-xs font-semibold text-gray-500" onClick={reset}><RotateCcw className="inline" size={12} /> Defaults</button></div>
      <ul className="space-y-2">
        {sorted.map((r) => (
          <li key={r.id} className={`rounded-2xl p-3 ring-1 ring-black/5 ${r.enabled ? "bg-white" : "bg-gray-50 opacity-60"}`}>
            <div className="flex items-center gap-2">
              <span className="text-xl">{KIND_META[r.kind].emoji}</span>
              <input className="min-w-0 flex-1 bg-transparent font-semibold outline-none" defaultValue={r.label} onBlur={(e) => e.target.value !== r.label && save({ ...r, label: e.target.value || KIND_META[r.kind].label })} aria-label="Reminder label" />
              <input type="time" className="rounded-xl bg-gray-100 px-2 py-1 text-sm" value={r.time} onChange={(e) => save({ ...r, time: e.target.value })} aria-label="Time" />
              <label className="relative inline-flex cursor-pointer items-center" aria-label="Enabled">
                <input type="checkbox" className="peer sr-only" checked={r.enabled} onChange={(e) => save({ ...r, enabled: e.target.checked })} />
                <span className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-leaf-600" /><span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
              </label>
            </div>
            <div className="mt-2 flex items-center gap-1">
              {DAYS.map((d, i) => (
                <button key={i} onClick={() => save({ ...r, days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })}
                  className={`h-7 w-7 rounded-full text-xs font-bold ${r.days.includes(i) ? "bg-leaf-600 text-white" : "bg-gray-100 text-gray-500"}`} aria-pressed={r.days.includes(i)}>{d}</button>
              ))}
              <button className="ml-auto p-1 text-gray-400 hover:text-chili" onClick={() => remove(r.id)} aria-label="Delete reminder"><Trash2 size={15} /></button>
            </div>
            {r.kind === "water" && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                every <select className="rounded-xl bg-gray-100 px-2 py-1" value={r.interval_min ?? 90} onChange={(e) => save({ ...r, interval_min: Number(e.target.value), end_time: r.end_time ?? "20:00" })}>
                  {[60, 90, 120, 180].map((m) => <option key={m} value={m}>{m / 60} h</option>)}</select>
                until <input type="time" className="rounded-xl bg-gray-100 px-2 py-1" value={r.end_time ?? "20:00"} onChange={(e) => save({ ...r, end_time: e.target.value, interval_min: r.interval_min ?? 90 })} />
                <span className="text-xs text-gray-400">({slotsForDay(r).length}× a day)</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="mt-3 flex flex-wrap gap-2">{(Object.keys(KIND_META) as ReminderKind[]).map((k) => <button key={k} className="chip-off" onClick={() => add(k)}>{KIND_META[k].emoji} {KIND_META[k].label}</button>)}</div>
      ) : <button className="btn-soft mt-3 w-full" onClick={() => setAdding(true)}><Plus size={16} /> Add reminder</button>}
    </section>
  );
}

function Notifications() {
  const app = useApp();
  const [perm, setPerm] = useState<string>("default");
  const [msg, setMsg] = useState("");
  useEffect(() => { if (pushSupported()) setPerm(Notification.permission); }, []);
  async function enable() {
    const r = await enablePush(app.repo);
    setMsg(r.message);
    if (pushSupported()) setPerm(Notification.permission);
    app.toast({ text: r.ok ? "Notifications enabled" : "Notifications not enabled", tone: r.ok ? "good" : "warn", emoji: r.ok ? "🔔" : "ℹ️" });
  }
  return (
    <section className="card space-y-2 p-4">
      <h2 className="font-extrabold">Notifications 🔔</h2>
      <p className="text-sm text-gray-600">Status: <b>{perm === "granted" ? "Allowed" : perm === "denied" ? "Blocked" : "Not set up"}</b>{!app.status.push && app.repo.mode === "supabase" ? " · server push keys missing" : ""}</p>
      {isIOS() && !isStandalone() && <p className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-900">📱 iPhone: notifications only work after you <b>add FitFam to your Home Screen</b> (iOS 16.4+) and open it from there. See "Install on iPhone" below.</p>}
      <button className="btn-primary w-full" onClick={enable}><Bell size={16} /> {perm === "granted" ? "Re-connect notifications" : "Turn on notifications"}</button>
      {perm === "granted" && <button className="btn-ghost w-full text-sm" onClick={() => showLocalNotification("🍃 FitFam test", "Notifications are working!")}>Send a test notification</button>}
      {msg && <p className="text-sm text-gray-600">{msg}</p>}
      <p className="text-xs text-gray-500">When the app is open, reminders also appear as an in-app banner, so you never miss one even if notifications are off.</p>
    </section>
  );
}

function InstallGuide() {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => setStandalone(isStandalone()), []);
  if (standalone) return <section className="card p-4 text-sm"><Smartphone className="mr-1 inline text-leaf-600" size={18} /><b>Installed</b> – you're using the FitFam app. 🎉</section>;
  return (
    <section className="card p-4">
      <h2 className="mb-2 font-extrabold"><Smartphone className="mr-1 inline" size={18} />Install on iPhone</h2>
      <ol className="space-y-2 text-sm text-gray-700">
        <li>1. Open this site in <b>Safari</b>.</li>
        <li>2. Tap the <b>Share</b> button <Share className="inline" size={14} /> at the bottom.</li>
        <li>3. Scroll and tap <b>Add to Home Screen</b> <SquarePlus className="inline" size={14} />, then <b>Add</b>.</li>
        <li>4. Open <b>FitFam AI</b> from your Home Screen, then turn on notifications above.</li>
      </ol>
      <p className="mt-2 text-xs text-gray-500">Android / Chrome: menu ⋮ → Install app. Desktop Chrome/Edge: install icon in the address bar.</p>
    </section>
  );
}
