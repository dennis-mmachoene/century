/**
 * Runs once when a Next.js server instance starts.
 * Validates env vars so a misconfigured deploy fails fast at boot.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnvAtBoot } = await import("./instrumentation-node");
    validateEnvAtBoot();
  }
}
