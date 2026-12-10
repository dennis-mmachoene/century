import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <>
      <h1>Terms of use</h1>
      <p className="updated">Last updated 10 December 2026</p>

      <p>
        Century is a free push-up tracker run by Open Air. By creating an account, you agree to
        these terms. They&apos;re short on purpose.
      </p>

      <h2>Your health comes first</h2>
      <p>
        Century counts push-ups. It isn&apos;t medical or fitness advice. Build up slowly, stop if
        something hurts, and check with a doctor if you have any health concerns before starting a
        new exercise habit.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Use your own email address and keep your password to yourself.</li>
        <li>You&apos;re responsible for what happens in your account.</li>
        <li>One person per account.</li>
      </ul>

      <h2>Fair use</h2>
      <p>
        Please don&apos;t try to break, overload or get into parts of Century that aren&apos;t
        yours, or use it to harm anyone. We may suspend accounts that do.
      </p>

      <h2>Your data</h2>
      <p>
        Your sets belong to you. You can download or delete them at any time. Our{" "}
        <Link href="/privacy">privacy notice</Link> explains what we keep and why.
      </p>

      <h2>The service</h2>
      <p>
        We work to keep Century running and your data safe, but we can&apos;t promise it will always
        be available or free of mistakes. We may change or stop the service. If we ever shut it
        down, we&apos;ll give you time to download your data first.
      </p>
      <p>
        As far as the law allows, Open Air isn&apos;t liable for losses from using Century. Nothing
        here takes away rights you have under South African consumer law.
      </p>

      <h2>Changes</h2>
      <p>
        If we change these terms in a way that matters, we&apos;ll update the date above and tell
        you in the app. South African law applies.
      </p>
    </>
  );
}
