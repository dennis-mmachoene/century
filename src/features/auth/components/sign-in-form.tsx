"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { keepFormValues } from "@/lib/client/keep-form-values";
import { PasswordField, TextField } from "@/components/ui/text-field";
import { signInAction, type AuthFormState } from "../actions";
import { FormAlert } from "./form-alert";

export function SignInForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signInAction, null);
  const error = state && !state.ok ? state.error : null;

  return (
    <form
      action={action}
      onSubmit={keepFormValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <FormAlert message={error?.message} />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        maxLength={254}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        maxLength={256}
      />
      <Link
        href="/forgot-password"
        className="-mt-1 self-end text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
      >
        Forgot password?
      </Link>
      <Button
        type="submit"
        size="lg"
        pill
        disabled={pending}
        aria-busy={pending}
        className="mt-2 w-full"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Signing in" : "Sign in"}
      </Button>
    </form>
  );
}
