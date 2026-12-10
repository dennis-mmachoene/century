"use client";

import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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

const DURATION_MS = 5000;

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/**
 * Toasts appear at the bottom, above the mobile quick-add bar.
 * Only the newest one shows, so rapid logging doesn't stack a pile of toasts.
 */
export function ToastProvider({
  children,
  bottomOffsetClass = "bottom-6",
}: {
  children: ReactNode;
  /** Tailwind class to lift toasts above sticky bars. */
  bottomOffsetClass?: string;
}) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const nextId = useRef(1);
  const reduce = useReducedMotion();

  const dismiss = useCallback((id: number) => {
    setToast((t) => (t?.id === id ? null : t));
  }, []);

  const show = useCallback(
    (message: string, action?: ToastAction, tone: ToastTone = "success") => {
      const id = nextId.current++;
      setToast(action ? { id, message, tone, action } : { id, message, tone });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss],
  );

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4 ${bottomOffsetClass}`}
      >
        <AnimatePresence mode="popLayout">
          {toast ? (
            <ToastCard key={toast.id} toast={toast} reduce={Boolean(reduce)} onDismiss={dismiss} />
          ) : null}
        </AnimatePresence>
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
  reduce,
  onDismiss,
}: {
  toast: ToastItem;
  reduce: boolean;
  onDismiss: (id: number) => void;
}) {
  const present = useIsPresent();
  return (
    <motion.div
      inert={!present}
      aria-hidden={!present || undefined}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={`flex min-h-14 w-full max-w-sm items-center gap-3 rounded-2xl bg-toast py-2 pr-2 pl-4 text-on-toast shadow-pop ${
        present ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {toast.tone === "error" ? (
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
