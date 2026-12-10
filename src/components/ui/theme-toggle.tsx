"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import type { Theme } from "@/components/theme-provider";

const noop = () => () => {};

/** True only after hydration, so server and first client render match. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Switches theme with a short colour transition (never on first load). */
export function useThemeSwitch(): { theme: Theme; setTheme: (t: Theme) => void } {
  const { resolvedTheme, setTheme } = useTheme();
  const theme: Theme = resolvedTheme === "dark" ? "dark" : "light";
  return {
    theme,
    setTheme(next) {
      const root = document.documentElement;
      root.classList.add("theme-transition");
      setTheme(next);
      window.setTimeout(() => root.classList.remove("theme-transition"), 320);
    },
  };
}

/** Two-state Sun/Moon toggle for the header. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const mounted = useMounted();
  const { theme, setTheme } = useThemeSwitch();
  const reduce = useReducedMotion();
  const isDark = mounted && theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={`relative inline-flex size-11 items-center justify-center overflow-hidden rounded-full border border-line bg-surface text-ink shadow-card transition-transform duration-200 hover:scale-105 active:scale-95 motion-reduce:hover:scale-100 ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? "moon" : "sun"}
          initial={reduce ? { opacity: 0 } : { rotate: -90, scale: 0.4, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { rotate: 0, scale: 1, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { rotate: 90, scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="inline-flex"
        >
          {isDark ? (
            <Moon className="size-5 text-violet-strong" aria-hidden="true" />
          ) : (
            <Sun className="size-5 text-sun-strong" aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
