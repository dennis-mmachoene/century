import type { Metadata } from "next";
import Link from "next/link";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  const contact = getEnv().PRIVACY_CONTACT_EMAIL;
  return (
    <>
      <h1>Privacy notice</h1>
      <p className="updated">Last updated 10 December 2026</p>

      <p>
        Century is a push-up tracker run by Open Air. This page explains, in plain words, what we
        keep about you, why, and what you can do about it. We follow South Africa&apos;s Protection
        of Personal Information Act (POPIA).
      </p>

      <h2>What we keep</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your name, email address, and whether you&apos;ve confirmed
          the email.
        </li>
        <li>
          <strong>Your password, scrambled:</strong> we store a one-way hash (bcrypt), never the
          password itself. Nobody at Open Air can read it.
        </li>
        <li>
          <strong>Google sign-in:</strong> if you use it, we keep only Google&apos;s ID for your
          account, so we can recognise you next time. We don&apos;t keep Google access tokens.
        </li>
        <li>
          <strong>Your sets:</strong> how many push-ups, and when you logged them.
        </li>
        <li>
          <strong>Your settings:</strong> daily target (and past targets, so old days are judged
          fairly), and your timezone.
        </li>
      </ul>

      <h2>Why we keep it</h2>
      <p>
        Only to run Century for you: to sign you in, count your push-ups, work out your streaks, and
        send the emails you need (confirming your address and resetting your password). We
        don&apos;t sell your data, show ads, or send marketing emails.
      </p>

      <h2>Cookies and your browser</h2>
      <p>
        We use one cookie, to keep you signed in. It&apos;s required for the app to work. There are
        no analytics or tracking cookies. Your browser also remembers a few small things for you:
        light or dark theme, your last custom set size, and whether you&apos;ve seen today&apos;s
        celebration. These stay on your device.
      </p>

      <h2>Who helps us run Century</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the app.
        </li>
        <li>
          <strong>MongoDB Atlas</strong> stores the data above.
        </li>
        <li>
          <strong>Upstash</strong> counts sign-in attempts to stop password guessing. It only sees
          scrambled (hashed) emails and IP addresses, and forgets them within a few hours.
        </li>
        <li>
          <strong>Google (Gmail)</strong> delivers our emails. Google also handles &quot;Continue
          with Google&quot; if you choose it.
        </li>
      </ul>
      <p>
        These services may store data outside South Africa. We only share what each one needs to do
        its job.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account and sets: until you delete your account.</li>
        <li>A set you delete: removed for good after 24 hours (so you can undo).</li>
        <li>Email links: they stop working after 30 minutes (reset) or 24 hours (confirm).</li>
        <li>
          When you delete your account, we erase everything straight away. Our database
          provider&apos;s backups may hold a copy for a short time after that, until they expire.
        </li>
      </ul>

      <h2>Your rights</h2>
      <ul>
        <li>
          <strong>See and take your data:</strong> download everything as a file from{" "}
          <Link href="/settings">Settings</Link>.
        </li>
        <li>
          <strong>Correct it:</strong> change your name, target and timezone in Settings, and edit
          or delete any set.
        </li>
        <li>
          <strong>Delete it:</strong> delete your account in Settings. It&apos;s immediate and
          permanent.
        </li>
        <li>
          <strong>Complain:</strong> you can contact South Africa&apos;s Information Regulator at{" "}
          <a href="https://inforegulator.org.za/complaints/" rel="noreferrer">
            inforegulator.org.za
          </a>
          .
        </li>
      </ul>

      <h2>Keeping it safe</h2>
      <p>
        Everything travels over encrypted connections. Passwords are hashed, sign-in attempts are
        limited, and each person can only ever see their own data.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about your data?{" "}
        {contact ? (
          <>
            Email <a href={`mailto:${contact}`}>{contact}</a>.
          </>
        ) : (
          "Contact Open Air, the team behind Century."
        )}
      </p>

      <h2>Changes</h2>
      <p>
        If we change this notice in a way that matters, we&apos;ll update the date above and tell
        you in the app.
      </p>
    </>
  );
}
