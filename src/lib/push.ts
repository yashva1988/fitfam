"use client";
import type { Repo } from "./repo";

export const isIOS = () =>
  typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function registerSW() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try { return await navigator.serviceWorker.register("/sw.js", { scope: "/" }); } catch { return null; }
}

/** Must be called from a tap (iOS requires a user gesture). */
export async function enablePush(repo: Repo): Promise<{ ok: boolean; message: string }> {
  if (isIOS() && !isStandalone()) return { ok: false, message: "On iPhone, first add FitFam to your Home Screen (Share → Add to Home Screen), open it from there, then enable reminders." };
  if (!pushSupported()) return { ok: false, message: "This browser doesn't support notifications. In-app reminders will still show while FitFam is open." };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, message: "Notifications were not allowed. You can turn them on in your phone's Settings → Notifications → FitFam AI." };
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await registerSW());
  if (!reg) return { ok: false, message: "Could not start the background service." };
  if (!key || repo.mode === "demo") return { ok: true, message: "Notifications allowed. Reminders will pop up while the app is open (background push needs the cloud setup)." };
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  await repo.savePushSubscription(sub.toJSON());
  return { ok: true, message: "Reminders are on! You'll get notifications even when the app is closed." };
}

export async function showLocalNotification(title: string, body: string, url = "/home") {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return false;
  await reg.showNotification(title, { body, icon: "/icons/icon-192.png", data: { url } });
  return true;
}
