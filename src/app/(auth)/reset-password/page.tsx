import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, FormSkeleton } from "@/features/auth/components/auth-shell";
import { FormAlert } from "@/features/auth/components/form-alert";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { resetTokenSchema } from "@/features/auth/schemas";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The link carries a secret: never send it to other sites.
  referrer: "no-referrer",
};

async function ResetPanel({
  searchParams,
}: {
  searchParams: PageProps<"/reset-password">["searchParams"];
}) {
  const { token } = await searchParams;
  const parsed = resetTokenSchema.safeParse(token);
  if (!parsed.success) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert message="This reset link isn't complete. Try copying the whole link from the email, or ask for a new one." />
        <Link
          href="/forgot-password"
          className="font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          Get a new reset link
        </Link>
      </div>
    );
  }
  // Opening this page doesn't use up the link (email scanners open links too).
  // Only saving a new password does.
  return <ResetPasswordForm token={parsed.data} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="After this, you'll sign in with your new password on every device."
      footer={
        <Link
          href="/sign-in"
          className="font-semibold text-primary-strong underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<FormSkeleton />}>
        <ResetPanel searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
