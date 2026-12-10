"use client";

import { CheckCircle2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

/** Shown on the landing page after an account is deleted (/?deleted=1). */
export function DeletedNotice() {
  const params = useSearchParams();
  if (params.get("deleted") !== "1") return null;
  return (
    <div role="status" className="mx-auto mt-4 w-full max-w-[1100px] px-4 sm:px-6">
      <p className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm shadow-card">
        <CheckCircle2 className="size-5 shrink-0 text-lime-strong" aria-hidden="true" />
        Your account and all your data have been deleted. Thanks for training with Century.
      </p>
    </div>
  );
}
