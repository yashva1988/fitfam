"use client";
import { useEffect, useState } from "react";
import { X, Minus, Plus, TriangleAlert, Info, ShieldAlert } from "lucide-react";
import { useApp } from "./AppProvider";
import type { SafetyAdvice } from "@/lib/nutrition";

export function Ring({ value, max, size = 140, stroke = 14, color = "#16a34a", track = "#ecfdf5", children }: {
  value: number; max: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(pct), 60); return () => clearTimeout(t); }, [pct]);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ label, value, max, color, unit = "g", emoji }: { label: string; value: number; max: number; color: string; unit?: string; emoji?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-semibold text-gray-700">{emoji} {label}</span>
        <span className="text-gray-500"><b className="text-gray-800">{Math.round(value)}</b> / {Math.round(max)} {unit}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-rise max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] sm:rounded-[2rem]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-200 sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100" aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 99, format }: {
  value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; format?: (v: number) => string;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-gray-100 p-1">
      <button type="button" aria-label="Less" className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm active:scale-90 disabled:opacity-40"
        disabled={value - step < min - 1e-9} onClick={() => onChange(Math.round((value - step) * 100) / 100)}><Minus size={16} /></button>
      <span className="min-w-10 text-center font-bold">{format ? format(value) : value}</span>
      <button type="button" aria-label="More" className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm active:scale-90 disabled:opacity-40"
        disabled={value + step > max + 1e-9} onClick={() => onChange(Math.round((value + step) * 100) / 100)}><Plus size={16} /></button>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),12px)] z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div key={t.id} className={`animate-pop pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${
          t.tone === "warn" ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200" : t.tone === "good" ? "bg-leaf-600 text-white" : "bg-gray-900 text-white"}`}>
          {t.emoji && <span className="text-lg">{t.emoji}</span>}{t.text}
        </div>
      ))}
    </div>
  );
}

export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="safe-top mb-4 flex items-end justify-between gap-3">
      <div>
        <h1 className="h-title">{title}</h1>
        {subtitle && <p className="muted mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function SafetyCard({ advice }: { advice: SafetyAdvice }) {
  const tone = advice.level === "supervise" ? "bg-rose-50 ring-rose-200 text-rose-900" : advice.level === "caution" ? "bg-amber-50 ring-amber-200 text-amber-900" : "bg-sky-50 ring-sky-200 text-sky-900";
  const Icon = advice.level === "supervise" ? ShieldAlert : advice.level === "caution" ? TriangleAlert : Info;
  return (
    <div className={`flex gap-3 rounded-2xl p-4 ring-1 ${tone}`}>
      <Icon className="mt-0.5 shrink-0" size={20} />
      <div><p className="font-bold">{advice.title}</p><p className="mt-1 text-sm leading-relaxed opacity-90">{advice.message}</p></div>
    </div>
  );
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-8 text-center">
      <div className="mb-2 text-5xl">{emoji}</div>
      <p className="font-bold">{title}</p>
      {text && <p className="muted mt-1 max-w-xs">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  const colors = ["#16a34a", "#f59e0b", "#f97316", "#0ea5e9", "#8b5cf6", "#ef4444"];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible" aria-hidden>
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className="absolute h-2 w-2 rounded-sm" style={{
          left: `${5 + i * 5}%`, background: colors[i % colors.length],
          animation: `confetti ${0.9 + (i % 5) * 0.15}s ease-out ${(i % 4) * 0.05}s forwards`,
        }} />
      ))}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-gray-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-leaf-500 border-t-transparent" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}

export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="h-20 w-20 animate-pulse rounded-3xl shadow-lg" />
        <p className="font-bold text-leaf-700">FitFam AI</p>
      </div>
    </div>
  );
}
