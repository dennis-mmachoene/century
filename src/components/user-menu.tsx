"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { LogOut } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Avatar button that opens a small menu. Closes on Escape, outside click
 * or focus leaving. `signOutAction` is the Server Action from the auth
 * feature, passed in so this component never touches auth itself.
 */
export function UserMenu({
  name,
  email,
  signOutAction,
}: {
  name: string;
  email: string;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const initial = (name.trim()[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-primary to-sun text-base font-bold text-on-primary shadow-card transition-transform duration-200 hover:scale-105 active:scale-95 motion-reduce:hover:scale-100"
      >
        {initial}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Account"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className="absolute top-full right-0 z-50 mt-2 w-64 origin-top-right rounded-[20px] border border-line bg-surface p-2 shadow-pop"
          >
            <div className="px-3 py-2">
              <p className="truncate font-semibold">{name}</p>
              <p className="truncate text-sm text-muted">{email}</p>
            </div>
            <div className="my-1 h-px bg-line" />
            <form action={signOutAction}>
              <button
                type="submit"
                role="menuitem"
                className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-surface-2"
              >
                <LogOut className="size-4 text-muted" aria-hidden="true" />
                Sign out
              </button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
