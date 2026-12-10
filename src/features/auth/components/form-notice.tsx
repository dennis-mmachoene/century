import { CheckCircle2 } from "lucide-react";

/** Form-level good news (e.g. "check your inbox"), announced politely. */
export function FormNotice({ message }: { message?: string | undefined }) {
  return (
    <div role="status" aria-live="polite" className={message ? "" : "sr-only"}>
      {message ? (
        <p className="flex items-start gap-2 rounded-xl bg-primary-tint px-4 py-3 text-sm text-ink">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
          <span>{message}</span>
        </p>
      ) : null}
    </div>
  );
}
