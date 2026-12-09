"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { BottomNav } from "@/components/BottomNav";
import { ReminderWatcher } from "@/components/ReminderWatcher";
import { Splash, Toasts } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, user, profile } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (!profile?.onboarded) router.replace("/onboarding");
  }, [ready, user, profile, router]);

  if (!ready || !user || !profile?.onboarded) return <Splash />;
  return (
    <>
      <Toasts />
      <ReminderWatcher />
      <main className="safe-bottom mx-auto max-w-lg px-4">{children}</main>
      <BottomNav />
    </>
  );
}
