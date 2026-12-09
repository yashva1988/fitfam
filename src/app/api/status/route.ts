import { activeProvider } from "@/lib/server/ai";
/** Tells the app which optional features the server has keys for (no secrets returned). */
export async function GET() {
  return Response.json({
    ai: activeProvider() !== null,
    push: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
    cloud: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
  });
}
