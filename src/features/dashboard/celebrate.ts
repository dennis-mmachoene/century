/**
 * The 100/100 celebration: a sparkle and confetti burst in brand colours.
 * canvas-confetti is loaded only when needed, so it never slows first load.
 */

const STORAGE_PREFIX = "century:celebrated:";

/** Colours come from the CSS tokens, so the burst matches the theme. */
function brandColors(): string[] {
  const css = getComputedStyle(document.documentElement);
  return ["--primary", "--sun", "--lime", "--violet", "--pink"]
    .map((v) => css.getPropertyValue(v).trim())
    .filter(Boolean);
}

export function alreadyCelebrated(localDate: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + localDate) === "1";
  } catch {
    return false;
  }
}

export function markCelebrated(localDate: string): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + localDate, "1");
  } catch {
    // Storage can be unavailable (private mode). The in-memory guard still holds.
  }
}

/**
 * Fires the burst on a temporary full-screen canvas. Runs on the main thread
 * (no blob: worker), so it works under the strict Content-Security-Policy.
 */
export async function fireConfetti(origin: { x: number; y: number }): Promise<void> {
  const { default: confetti } = await import("canvas-confetti");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "60",
  });
  document.body.appendChild(canvas);
  const fire = confetti.create(canvas, {
    resize: true,
    useWorker: false,
    disableForReducedMotion: true,
  });
  const colors = brandColors();
  const base = { colors, origin };
  const bursts = [
    fire({ ...base, particleCount: 90, spread: 75, startVelocity: 42, scalar: 1 }),
    new Promise<void>((resolve) =>
      window.setTimeout(() => {
        void Promise.all([
          fire({ ...base, particleCount: 40, spread: 110, startVelocity: 28, scalar: 0.7 }),
          fire({
            ...base,
            particleCount: 18,
            spread: 360,
            startVelocity: 18,
            shapes: ["star"],
            scalar: 1.2,
          }),
        ]).then(() => resolve());
      }, 160),
    ),
  ];
  await Promise.all(bursts);
  fire.reset();
  canvas.remove();
}
