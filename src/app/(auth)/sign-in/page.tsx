import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { safeRedirectPath } from "@/lib/action-result";
import { isGoogleAuthEnabled } from "@/lib/env";
import { AuthShell, FormSkeleton, OrDivider } from "@/features/auth/components/auth-shell";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormNotice } from "@/features/auth/components/form-notice";
import { GoogleButton } from "@/features/auth/components/google-button";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

/** Friendly text for errors Auth.js puts in the URL (?error=...). */
function oauthErrorMessage(code: unknown): string | undefined {
  if (typeof code !== "string") return undefined;
  if (code === "OAuthAccountNotLinked") {
    return "That email already has an account. Sign in with your password instead.";
  }
  if (code === "AccessDenied") {
    return "Google couldn't confirm that email address, so we can't sign you in with it.";
  }
  return "Sign in didn't work. Please try again.";
}

async function SignInPanel({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"];
}) {
  const params = await searchParams;
  const callbackUrl = safeRedirectPath(params.callbackUrl);
  const google = isGoogleAuthEnabled();
  const notice =
    params.reset === "1"
      ? "Your password has been changed. Sign in with your new password."
      : params.ended === "1"
        ? "Your session has ended. Please sign in again."
        : undefined;

  return (
    <>
      <FormNotice message={notice} />
      <FormAlert message={oauthErrorMessage(params.error)} />
      {google ? (
        <>
          <GoogleButton callbackUrl={callbackUrl} />
          <OrDivider />
        </>
      ) : null}
      <SignInForm callbackUrl={callbackUrl} />
    </>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to log today's sets."
      footer={
        <>
          New to Century?{" "}
          <Link
            href="/sign-up"
            className="font-semibold text-primary-strong underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton />}>
        <SignInPanel searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
