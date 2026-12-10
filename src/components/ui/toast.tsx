"use client";

import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";

interface ToastAction {
  label: string;
  onClick: () => void;
}

type ToastTone = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

interface ToastApi {
  show: (message: string, action?: ToastAction, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** Success toasts disappear after this long (paused while hovered or focused). */
const SUCCESS_MS = 6000;

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/**
 * Toasts at the bottom of the screen, above the mobile quick-add bar.
 *
 * - At most one success toast (the newest) and one error toast at a time.
 * - Errors stay until dismissed, so a later success can't hide them.
 * - Success toasts auto-dismiss, but pause while hovered or focused (WCAG 2.2.1).
 * - `announceSuccess={false}` when the page has its own live region for the
 *   same news (the dashboard), so screen readers don't hear it twice.
 *   Errors are always announced.
 */
export function ToastProvider({
  children,
  bottomOffsetClass = "bottom-6",
  announceSuccess = true,
}: {
  children: ReactNode;
  bottomOffsetClass?: string;
  announceSuccess?: boolean;
}) {
  const [success, setSuccess] = useState<ToastItem | null>(null);
  const [error, setError] = useState<ToastItem | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setSuccess((t) => (t?.id === id ? null : t));
    setError((t) => (t?.id === id ? null : t));
  }, []);

  const show = useCallback((message: string, action?: ToastAction, tone: ToastTone = "success") => {
    const item: ToastItem = { id: nextId.current++, message, tone, ...(action ? { action } : {}) };
    if (tone === "error") setError(item);
    else setSuccess(item);
  }, []);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={api}>
      {children}
      <div
        className={`pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4 ${bottomOffsetClass}`}
      >
        <div role="alert" className="contents">
          <AnimatePresence mode="popLayout">
            {error ? <ToastCard key={error.id} toast={error} onDismiss={dismiss} /> : null}
          </AnimatePresence>
        </div>
        <div role="status" aria-live={announceSuccess ? "polite" : "off"} className="contents">
          <AnimatePresence mode="popLayout">
            {success ? (
              <ToastCard
                key={success.id}
                toast={success}
                onDismiss={dismiss}
                autoDismissMs={SUCCESS_MS}
              />
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </ToastContext>
  );
}

/**
 * One toast. While it animates out it is inert: its buttons can't be clicked
 * or focused and screen readers skip it, so "Undo" always means the newest toast.
 */
function ToastCard({
  toast,
  onDismiss,
  autoDismissMs,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
  autoDismissMs?: number;
}) {
  const present = useIsPresent();
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const remaining = useRef(autoDismissMs ?? 0);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!autoDismissMs || paused) return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(800, remaining.current - (Date.now() - startedAt.current));
    };
  }, [autoDismissMs, paused, onDismiss, toast.id]);

  const isError = toast.tone === "error";

  return (
    <motion.div
      inert={!present}
      aria-hidden={!present || undefined}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={`flex min-h-14 w-full max-w-sm items-center gap-3 rounded-2xl bg-toast py-2 pr-2 pl-4 text-on-toast shadow-pop ${
        present ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {isError ? (
        <AlertCircle className="size-5 shrink-0 text-pink" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="size-5 shrink-0 text-lime" aria-hidden="true" />
      )}
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      {toast.action ? (
        <button
          type="button"
          onClick={() => {
            toast.action?.onClick();
            onDismiss(toast.id);
          }}
          className="h-10 rounded-xl px-3 text-sm font-semibold text-sun hover:bg-white/10 focus-visible:outline-sun"
        >
          {toast.action.label}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="inline-flex size-10 items-center justify-center rounded-xl text-on-toast/70 hover:bg-white/10 hover:text-on-toast"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}
