"use client";

import { useActionState, useSyncExternalStore } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PasswordField, TextField } from "@/components/ui/text-field";
import { signUpAction, type AuthFormState } from "../actions";
import { FormAlert } from "./form-alert";

const noop = () => () => {};

/** The browser's IANA timezone. Empty on the server, filled after hydration. */
function useDetectedTimeZone(): string {
  return useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "",
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpAction, null);
  const timezone = useDetectedTimeZone();
  const error = state && !state.ok ? state.error : null;
  const fe = error?.fieldErrors;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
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
    </form>
  );
}
