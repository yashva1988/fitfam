"use client";
import { useEffect, useId, useState } from "react";

/** Animated water bottle. Fill rises smoothly with a gentle wave. */
export function WaterBottle({ value, max, height = 220 }: { value: number; max: number; height?: number }) {
  const id = useId().replace(/:/g, "");
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(pct), 50); return () => clearTimeout(t); }, [pct]);
  const W = 100, H = 200;
  const top = 40, bottom = 192;
  const level = bottom - (bottom - top) * p;
  const body = "M30 22 h40 v14 q0 6 8 12 q14 10 14 30 v100 q0 14 -14 14 h-56 q-14 0 -14 -14 v-100 q0 -20 14 -30 q8 -6 8 -12 z";
  return (
    <svg viewBox={`0 0 ${W} ${H + 4}`} style={{ height, width: (height * W) / (H + 4) }} role="img" aria-label={`${Math.round(pct * 100)}% of water goal`}>
      <defs>
        <clipPath id={`b${id}`}><path d={body} /></clipPath>
        <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#0284c7" /></linearGradient>
      </defs>
      <rect x="34" y="6" width="32" height="16" rx="5" fill="#0ea5e9" />
      <path d={body} fill="#f0f9ff" stroke="#bae6fd" strokeWidth="3" />
      <g clipPath={`url(#b${id})`}>
        <g style={{ transform: `translateY(${level}px)`, transition: "transform 900ms cubic-bezier(.2,.8,.2,1)" }}>
          <g className="wave">
            <path d="M0 6 q12.5 -8 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 v220 h-200 z" fill={`url(#g${id})`} />
          </g>
        </g>
      </g>
      <path d="M40 70 v80" stroke="white" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
      <text x="50" y="130" textAnchor="middle" fontSize="20" fontWeight="800" fill={p > 0.45 ? "white" : "#0369a1"}>{Math.round(pct * 100)}%</text>
    </svg>
  );
}
