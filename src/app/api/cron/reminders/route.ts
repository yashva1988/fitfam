import * as webpush from "web-push";
import { adminClient } from "@/lib/server/auth";
import { dueSlots, localParts, reminderMessage } from "@/lib/reminders";
import type { Reminder } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Sends due reminders as Web Push notifications.
 * Call every 5 minutes from a scheduler (Supabase pg_cron, GitHub Actions or cron-job.org)
 * with header:  Authorization: Bearer <CRON_SECRET>
 */
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = adminClient();
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!db || !pub || !priv) return Response.json({ error: "Supabase service key or VAPID keys missing" }, { status: 500 });
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", pub, priv);

  const { data: subs } = await db.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth");
  if (!subs?.length) return Response.json({ sent: 0, note: "no subscribers" });
  const userIds = [...new Set(subs.map((s) => s.user_id))];
  const [{ data: reminders }, { data: profiles }] = await Promise.all([
    db.from("reminders").select("*").eq("enabled", true).in("user_id", userIds),
    db.from("profiles").select("id,timezone").in("id", userIds),
  ]);
  const tz = new Map((profiles ?? []).map((p) => [p.id, p.timezone || "Asia/Kolkata"]));
  const now = new Date();
  let sent = 0, removed = 0, due = 0;

  for (const uid of userIds) {
    const mine = (reminders ?? []).filter((r) => r.user_id === uid).map((r) => ({
      ...r, time: String(r.time).slice(0, 5), end_time: r.end_time ? String(r.end_time).slice(0, 5) : null,
    })) as (Reminder & { user_id: string })[];
    if (!mine.length) continue;
    const slots = dueSlots(mine, localParts(now, tz.get(uid) ?? "Asia/Kolkata"), 10);
    for (const s of slots) {
      // claim the slot first so overlapping cron runs never double-send
      const { data: claimed } = await db.from("reminder_sends")
        .upsert({ reminder_id: s.reminder.id, slot_key: s.slotKey }, { onConflict: "reminder_id,slot_key", ignoreDuplicates: true })
        .select("reminder_id");
      if (!claimed?.length) continue;
      due++;
      const msg = reminderMessage(s.reminder, now.getDate() + now.getHours());
      for (const sub of subs.filter((x) => x.user_id === uid)) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(msg), { TTL: 3600, urgency: "normal" });
          sent++;
        } catch (e: unknown) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { await db.from("push_subscriptions").delete().eq("id", sub.id); removed++; }
          else console.error("push failed", code);
        }
      }
    }
  }
  // housekeeping: forget send records older than 3 days
  await db.from("reminder_sends").delete().lt("sent_at", new Date(Date.now() - 3 * 86400000).toISOString());
  return Response.json({ due, sent, removed });
}
export const GET = handle;
export const POST = handle;
