"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Splash } from "@/components/ui";

export default function Index() {
  const { ready, user, profile } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    router.replace(!user ? "/login" : profile?.onboarded ? "/home" : "/onboarding");
  }, [ready, user, profile, router]);
  return <Splash />;
}
