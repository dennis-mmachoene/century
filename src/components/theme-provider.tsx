"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/**
 * Exactly two themes, light by default. The OS setting is ignored.
 * next-themes adds a tiny inline script that sets class="dark" before the
 * first paint, so there is no flash of the wrong theme.
 */
export function ThemeProvider({ children, nonce }: { children: ReactNode; nonce?: string }) {
  return (
    <NextThemesProvider
      attribute="class"
      themes={[...THEMES]}
      defaultTheme="light"
      enableSystem={false}
      storageKey="century-theme"
      nonce={nonce}
    >
      {/* Animation <style> tags need the CSP nonce. reducedMotion="user" turns movement
          into simple fades for people who ask their device for less motion. */}
      <MotionConfig nonce={nonce} reducedMotion="user">
        {children}
      </MotionConfig>
    </NextThemesProvider>
  );
}
