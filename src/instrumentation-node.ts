import { getEnv } from "@/lib/env";

/** Node.js-only boot check. Kept separate so it never compiles for the Edge runtime. */
export function validateEnvAtBoot(): void {
  try {
    getEnv();
  } catch (err) {
    // The message lists variable names only, never values.
    console.error(err instanceof Error ? err.message : "Invalid environment variables");
    // On a long-running server (local `next dev` / `next start`), stop outright.
    // On Vercel, throwing marks the function as failed instead.
    if (!process.env.VERCEL) process.exit(1);
    throw err;
  }
}
