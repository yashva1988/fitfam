"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "./AppProvider";
import { dueSlots, reminderMessage } from "@/lib/reminders";
import { dayStr } from "@/lib/dates";
import { X } from "lucide-react";

/**
 * In-app reminder fallback. While FitFam is open, due reminders appear as a banner,
 * whether or not push notifications are enabled (no duplicate system notification).
 */
export function ReminderWatcher() {
  const { reminders } = useApp();
  const [banner, setBanner] = useState<{ title: string; body: string; url: string } | null>(null);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      const now = new Date();
      const due = dueSlots(reminders, { day: dayStr(now), dow: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() }, 2);
      for (const d of due) {
        const key = `fitfam-shown:${d.reminder.id}:${d.slotKey}`;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(key, "1");
        setBanner(reminderMessage(d.reminder, now.getDate()));
      }
    };
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, [reminders]);

  if (!banner) return null;
  return (
    <div className="fixed inset-x-3 top-[max(env(safe-area-inset-top),10px)] z-[55] mx-auto max-w-md animate-rise" role="status">
      <div className="flex items-start gap-3 rounded-3xl bg-gray-900 p-4 text-white shadow-2xl">
        <Link href={banner.url} onClick={() => setBanner(null)} className="flex-1">
          <p className="font-bold">{banner.title}</p>
          <p className="mt-0.5 text-sm text-white/80">{banner.body}</p>
        </Link>
        <button onClick={() => setBanner(null)} aria-label="Dismiss" className="rounded-full p-1 hover:bg-white/10"><X size={18} /></button>
      </div>
    </div>
  );
}
