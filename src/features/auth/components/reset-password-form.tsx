"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { keepFormValues } from "@/lib/client/keep-form-values";
import { PasswordField } from "@/components/ui/text-field";
import { resetPasswordAction, type AuthFormState } from "../actions";
import { FormAlert } from "./form-alert";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    resetPasswordAction,
    null,
  );
  const error = state && !state.ok ? state.error : null;
  const fe = error?.fieldErrors;
  const linkDead = error?.code === "not_found";

  return (
    <form
      action={action}
      onSubmit={keepFormValues(action)}
      className="flex flex-col gap-4"
      noValidate
    >
      <input type="hidden" name="token" value={token} />
      <FormAlert message={error && !fe ? error.message : undefined} />
      {linkDead ? (
        <Link
          href="/forgot-password"
          className="font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          Get a new reset link
        </Link>
      ) : null}
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        required
        minLength={10}
        hint="At least 10 characters."
        errors={fe?.password}
      />
      <PasswordField
        label="Type it again"
        name="confirm"
        autoComplete="new-password"
        required
        errors={fe?.confirm}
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
        {pending ? "Saving" : "Save new password"}
      </Button>
    </form>
  );
}
