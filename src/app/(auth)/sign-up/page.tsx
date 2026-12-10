import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { isGoogleAuthEnabled } from "@/lib/env";
import { AuthShell, FormSkeleton, OrDivider } from "@/features/auth/components/auth-shell";
import { GoogleButton } from "@/features/auth/components/google-button";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create account" };

async function SignUpPanel() {
  // Read env at request time, not at build time.
  await connection();
  const google = isGoogleAuthEnabled();
  return (
    <>
      {google ? (
        <>
          <GoogleButton callbackUrl="/dashboard" />
          <OrDivider />
        </>
      ) : null}
      <SignUpForm />
    </>
  );
}

export default function SignUpPage() {
  return (
    <AuthShell
      title="Start your century"
      subtitle="100 push-ups a day, one set at a time."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-semibold text-primary-strong underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton rows={3} />}>
        <SignUpPanel />
      </Suspense>
    </AuthShell>
  );
}
