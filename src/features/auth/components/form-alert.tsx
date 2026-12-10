import { AlertCircle } from "lucide-react";

/** Form-level error, announced to screen readers when it appears. */
export function FormAlert({ message }: { message?: string | undefined }) {
  return (
    <div role="alert" aria-live="assertive" className={message ? "" : "sr-only"}>
      {message ? (
        <p className="flex items-start gap-2 rounded-xl bg-danger-tint px-4 py-3 text-sm text-danger-strong">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </p>
      ) : null}
    </div>
  );
}
