"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  /** Text on the button that opens the dialog, e.g. "Delete". */
  label: React.ReactNode;
  /** Accessible name for the opening button when the label alone is vague ("Delete Frappes"). */
  ariaLabel?: string;
  /** Names the thing, e.g. "Delete the Frappes category?" */
  title: string;
  /** What happens and whether it can be undone. */
  body?: React.ReactNode;
  /** The destructive verb on the confirm button, e.g. "Delete category". */
  confirmLabel: string;
  /** Runs only after the person confirms. Return an error message to keep the dialog open. */
  onConfirm: () => Promise<string | null | void>;
  className?: string;
  disabled?: boolean;
};

/**
 * A button that asks before doing something permanent. Cancel has focus first, Escape cancels,
 * and the action runs only from the explicit confirm button.
 */
export function ConfirmButton({ label, ariaLabel, title, body, confirmLabel, onConfirm, className, disabled }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      cancelRef.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await onConfirm();
    setBusy(false);
    if (typeof res === "string" && res) setError(res);
    else setOpen(false);
  }

  return (
    <>
      <button type="button" className={className ?? "btn btn-quiet text-danger"} aria-label={ariaLabel} disabled={disabled} onClick={() => { setError(null); setOpen(true); }}>
        {label}
      </button>
      <dialog ref={ref} className="order-dialog" aria-labelledby={`${id}-t`} aria-describedby={body ? `${id}-b` : undefined}
        onCancel={(e) => { if (busy) e.preventDefault(); }} onClose={() => setOpen(false)}>
        <div className="order-dialog-panel">
          <h2 id={`${id}-t`} className="text-[1.5rem] leading-tight">{title}</h2>
          {body && <div id={`${id}-b`} className="mt-2 text-[0.9375rem] text-warmgray">{body}</div>}
          {error && <p role="alert" className="mt-3 text-[0.9375rem] text-danger">{error}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button ref={cancelRef} type="button" className="btn btn-secondary" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={confirm}>{busy ? "Working…" : confirmLabel}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
