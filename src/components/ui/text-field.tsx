"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  errors?: string[] | undefined;
  hint?: string;
  /** Content inside the right edge of the input, e.g. a show/hide button. */
  end?: ReactNode;
}

/** Large labelled input with accessible hint and inline error text. */
export function TextField({
  label,
  errors,
  hint,
  end,
  id,
  className = "",
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const hasError = Boolean(errors && errors.length > 0);
  const describedBy = [hint ? hintId : null, hasError ? errorId : null].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy || undefined}
          className={`h-14 w-full rounded-2xl border-2 bg-surface-2 px-4 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-line focus:bg-surface focus-visible:border-primary focus-visible:outline-none ${
            hasError ? "border-danger bg-danger-tint" : "border-transparent"
          } ${end ? "pr-14" : ""} ${className}`}
          {...props}
        />
        {end ? <div className="absolute inset-y-0 right-1.5 flex items-center">{end}</div> : null}
      </div>
      {hint && !hasError ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-sm font-medium text-danger-strong"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {errors?.[0]}
        </p>
      ) : null}
    </div>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "end">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      end={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-ink"
        >
          {visible ? (
            <EyeOff className="size-5" aria-hidden="true" />
          ) : (
            <Eye className="size-5" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}
