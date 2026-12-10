"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useDetectedTimeZone } from "@/lib/hooks/use-mounted";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { keepFormValues } from "@/lib/client/keep-form-values";
import { PasswordField, TextField } from "@/components/ui/text-field";
import { signUpAction, type AuthFormState } from "../actions";
import { FormAlert } from "./form-alert";

export function SignUpForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpAction, null);
  const timezone = useDetectedTimeZone();
  const error = state && !state.ok ? state.error : null;
  const fe = error?.fieldErrors;

  return (
    <form
      action={action}
      onSubmit={keepFormValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <input type="hidden" name="timezone" value={timezone} />
      <FormAlert message={error?.message} />
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        required
        maxLength={60}
        errors={fe?.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        maxLength={254}
        errors={fe?.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        minLength={10}
        hint="At least 10 characters."
        errors={fe?.password}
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
        {pending ? "Creating account" : "Create account"}
      </Button>
      <p className="text-center text-sm text-muted">
        By creating an account, you agree to our{" "}
        <Link
          href="/terms"
          className="font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          terms
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          privacy notice
        </Link>
        .
      </p>
    </form>
  );
}
