"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, MessagesSquare, Plus, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/cari", label: "Cari", icon: Layers },
  { href: "/sesi", label: "Sesi", icon: MessagesSquare },
  { href: "/rencana/baru", label: "Rencana", icon: Plus, center: true },
  { href: "/profil", label: "Profil", icon: UserRound },
] as const;

/** Bottom nav: Cari · Sesi · + Rencana · Profil (PRD §6), 64px + safe area. */
export function BottomNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-16 grid-cols-4">
        {TABS.map((t) => {
          const active = path === t.href || (t.href !== "/rencana/baru" && path.startsWith(`${t.href}/`));
          const Icon = t.icon;
          if ("center" in t) {
            return (
              <li key={t.href} className="grid place-items-center">
                <Link
                  href={t.href}
                  aria-label="Bikin Rencana baru"
                  className="press -mt-7 grid size-14 place-items-center rounded-full border-2 border-ink bg-cobalt text-white shadow-[0_0_0_5px_#fff]"
                >
                  <Plus className="size-7" strokeWidth={3} aria-hidden />
                </Link>
              </li>
            );
          }
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-0.5 text-xs font-bold",
                  active ? "text-cobalt" : "text-muted-foreground",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.5 : 2} aria-hidden />
                {t.label}
                {t.href === "/sesi" && unread > 0 ? (
                  <span className="absolute top-1.5 right-[calc(50%-22px)] grid min-w-5 place-items-center rounded-full border-2 border-white bg-destructive px-1 text-[11px] leading-4 text-white">
                    <span className="sr-only">Pesan baru di </span>
                    {unread}
                    <span className="sr-only"> Sesi</span>
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
