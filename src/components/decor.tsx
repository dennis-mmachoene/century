/**
 * Soft colour blobs for hero areas. Uses radial gradients instead of
 * CSS blur filters, which keeps it cheap to paint on phones.
 */
type BlobTone = "primary" | "sun" | "lime" | "violet" | "pink";

const color: Record<BlobTone, string> = {
  primary: "var(--primary)",
  sun: "var(--sun)",
  lime: "var(--lime)",
  violet: "var(--violet)",
  pink: "var(--pink)",
};

export function Blob({
  tone,
  className = "",
  strength = 32,
}: {
  tone: BlobTone;
  /** Position and size, e.g. "-top-20 left-1/3 size-[28rem]". */
  className?: string;
  /** Opacity of the centre, in percent. */
  strength?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full dark:opacity-45 ${className}`}
      style={{
        background: `radial-gradient(closest-side, color-mix(in oklab, ${color[tone]} ${strength}%, transparent), transparent)`,
      }}
    />
  );
}

/** Faint dotted texture that fades out towards the edges. */
export function Dots({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute bg-dots [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] ${className}`}
    />
  );
}
