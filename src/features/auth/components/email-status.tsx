"use client";

import { MailCheck, MailWarning, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { callAction } from "@/lib/client/call-action";
import { resendVerificationAction } from "../actions";

export type EmailLinkResult = "confirmed" | "invalid" | "error";

/**
 * Shows the result of a "Confirm your email" link, and reminds people who
 * haven't confirmed yet (with a button to send the link again).
 */
export function EmailStatus({
  result,
  verified,
  email,
}: {
  result: EmailLinkResult | undefined;
  verified: boolean;
  email: string;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (dismissed || (verified && result !== "confirmed")) return null;

  if (verified) {
    return (
      <Banner icon={MailCheck} tone="bg-lime-tint" onDismiss={() => setDismissed(true)}>
        Thanks, your email is confirmed.
      </Banner>
    );
  }

  async function resend() {
    setSending(true);
    const res = await callAction(() => resendVerificationAction());
    setSending(false);
    setMessage(res.ok ? res.data : res.error.message);
  }

  return (
    <Banner icon={MailWarning} tone="bg-sun-tint" onDismiss={() => setDismissed(true)}>
      <span>
        {result === "invalid"
          ? "That confirmation link has expired or was already used. "
          : result === "error"
            ? "We couldn't confirm your email just now. "
            : ""}
        Please confirm your email, <span className="font-semibold">{email}</span>. It lets you reset
        your password if you forget it.
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" pill disabled={sending} onClick={() => void resend()}>
          {sending ? "Sending" : "Send the link again"}
        </Button>
        <span role="status" className="text-sm">
          {message}
        </span>
      </span>
    </Banner>
  );
}

function Banner({
  icon: Icon,
  tone,
  onDismiss,
  children,
}: {
  icon: typeof MailCheck;
  tone: string;
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={`mb-6 flex items-start gap-3 rounded-2xl px-4 py-3 text-sm ${tone}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="flex flex-1 flex-col">{children}</div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="-my-1 -mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-xl hover:bg-ink/5"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
