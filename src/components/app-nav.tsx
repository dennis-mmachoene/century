"use client";

import { CalendarDays, Home, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const APP_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Today", icon: Home },
  { href: "/history", label: "History", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Pill navigation for the signed-in app. Marks the current page with aria-current. */
export function AppNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="App" className={className}>
      <ul className="flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-card">
        {APP_LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors sm:px-4 ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className={active ? "" : "max-sm:sr-only"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
