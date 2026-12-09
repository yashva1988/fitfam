"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Toasts } from "@/components/ui";
import { Lock, Mail, User } from "lucide-react";

export default function Login() {
  const { repo, ready, user, profile, refresh, toast } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const demo = repo.mode === "demo";

  useEffect(() => {
    if (ready && user) router.replace(profile?.onboarded ? "/home" : "/onboarding");
  }, [ready, user, profile, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      if (mode === "in") await repo.signIn(email.trim(), pw);
      else {
        if (pw.length < 8) throw new Error("Use at least 8 characters for your password.");
        const r = await repo.signUp(email.trim(), pw, name.trim());
        if (r.needsConfirmation) { setMsg("Check your email to confirm your account, then sign in here."); setMode("in"); setBusy(false); return; }
      }
      await refresh();
    } catch (err) {
      toast({ text: err instanceof Error ? err.message : "Sign-in failed", tone: "warn", emoji: "⚠️" });
    }
    setBusy(false);
  }

  async function forgot() {
    if (!email) return toast({ text: "Type your email first", tone: "warn" });
    try { await repo.resetPassword(email.trim()); setMsg("Password reset email sent."); } catch (e) { toast({ text: String(e), tone: "warn" }); }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Toasts />
      <div className="mb-8 text-center">
        <img src="/icons/icon-192.png" alt="" className="mx-auto mb-4 h-20 w-20 rounded-3xl shadow-xl" />
        <h1 className="text-3xl font-extrabold tracking-tight">FitFam <span className="text-leaf-600">AI</span></h1>
        <p className="mt-2 text-gray-600">Your South Indian nutrition coach – for the whole family 🍃</p>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-6">
        <div className="grid grid-cols-2 rounded-full bg-gray-100 p-1 text-sm font-bold">
          {(["in", "up"] as const).map((m) => (
            <button type="button" key={m} onClick={() => setMode(m)} className={`rounded-full py-2 transition ${mode === m ? "bg-white shadow" : "text-gray-500"}`}>
              {m === "in" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>
        {mode === "up" && (
          <label className="block"><span className="label">Your name</span>
            <div className="relative"><User className="absolute left-4 top-3.5 text-gray-400" size={18} />
              <input className="input pl-11" value={name} onChange={(e) => setName(e.target.value)} placeholder="Yashvanth" required autoComplete="name" /></div>
          </label>
        )}
        <label className="block"><span className="label">Email</span>
          <div className="relative"><Mail className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input className="input pl-11" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" /></div>
        </label>
        <label className="block"><span className="label">Password</span>
          <div className="relative"><Lock className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input className="input pl-11" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" required={!demo} minLength={demo ? 0 : 6}
              autoComplete={mode === "in" ? "current-password" : "new-password"} /></div>
        </label>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create my account"}</button>
        {mode === "in" && !demo && <button type="button" onClick={forgot} className="w-full text-center text-sm font-semibold text-leaf-700">Forgot password?</button>}
        {msg && <p className="rounded-2xl bg-leaf-50 p-3 text-center text-sm text-leaf-800">{msg}</p>}
      </form>

      {demo && (
        <p className="mt-5 rounded-2xl bg-amber-50 p-4 text-center text-sm text-amber-900 ring-1 ring-amber-200">
          <b>Demo mode:</b> no cloud database is connected, so your data stays only in this browser. Any email works. See the README to connect Supabase for secure accounts and sync.
        </p>
      )}
      <p className="mt-6 text-center text-xs text-gray-400">FitFam AI gives general nutrition guidance, not medical advice.</p>
    </div>
  );
}
