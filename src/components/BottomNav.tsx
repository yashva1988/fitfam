"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, UtensilsCrossed, Camera, ChartLine, User } from "lucide-react";

const TABS = [
  { href: "/home", label: "Home", Icon: House },
  { href: "/plan", label: "Diet Plan", Icon: UtensilsCrossed },
  { href: "/snap", label: "Snap Meal", Icon: Camera, center: true },
  { href: "/progress", label: "Progress", Icon: ChartLine },
  { href: "/profile", label: "Profile", Icon: User },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl" aria-label="Main">
      <ul className="mx-auto flex max-w-lg items-end justify-around px-2 pt-1.5">
        {TABS.map(({ href, label, Icon, center }) => {
          const active = path.startsWith(href);
          if (center)
            return (
              <li key={href} className="-mt-6">
                <Link href={href} aria-current={active ? "page" : undefined} className="flex flex-col items-center gap-0.5">
                  <span className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-sambar to-chili text-white shadow-lg shadow-orange-500/40 ring-4 ring-white transition active:scale-90 ${active ? "scale-105" : ""}`}>
                    <Icon size={26} />
                  </span>
                  <span className={`text-[11px] font-semibold ${active ? "text-sambar" : "text-gray-500"}`}>{label}</span>
                </Link>
              </li>
            );
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`flex w-16 flex-col items-center gap-0.5 rounded-2xl py-1.5 transition ${active ? "text-leaf-700" : "text-gray-500"}`}>
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${active ? "bg-leaf-100" : ""}`}><Icon size={21} /></span>
                <span className="text-[11px] font-semibold">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
