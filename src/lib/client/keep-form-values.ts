import { startTransition, type FormEvent } from "react";

/**
 * React clears a form after its action runs, even when the action returns an
 * error, so people would have to retype everything. Submitting through this
 * handler keeps what they typed. The form's `action` stays as a fallback for
 * when JavaScript hasn't loaded.
 */
export function keepFormValues(dispatch: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };
}
