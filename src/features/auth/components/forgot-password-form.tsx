"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { keepFormValues } from "@/lib/client/keep-form-values";
import { TextField } from "@/components/ui/text-field";
import { requestPasswordResetAction, type AuthFormState } from "../actions";
import { FormAlert } from "./form-alert";
import { FormNotice } from "./form-notice";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    requestPasswordResetAction,
    null,
  );
  const error = state && !state.ok ? state.error : null;
  const sent = state?.ok ? state.data : undefined;

  return (
    <form
      action={action}
      onSubmit={keepFormValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <FormNotice message={sent} />
      <FormAlert message={error && !error.fieldErrors ? error.message : undefined} />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        maxLength={254}
        errors={error?.fieldErrors?.email}
      />
      <Button
        type="submit"
        size="lg"
        pill
        disabled={pending}
        aria-busy={pending}
        className="mt-2 w-full"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Sending" : sent ? "Send another link" : "Send reset link"}
      </Button>
    </form>
  );
}
