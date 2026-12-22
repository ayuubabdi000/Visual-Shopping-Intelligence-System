"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  /** id of the panel's heading */
  labelledBy: string;
  /** side: slides in from the right (cart, wishlist) · center: a modal card (product details) */
  variant: "side" | "center";
  children: ReactNode;
};

const VARIANTS = {
  side: "sheet-side m-0 ml-auto h-dvh max-h-none w-full max-w-md",
  center: "sheet-center m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl",
};

/**
 * A panel built on the native <dialog>: it keeps keyboard focus inside, closes with Escape,
 * returns focus to the button that opened it, and closes when the dimmed backdrop is clicked.
 */
export default function Sheet({ open, onClose, labelledBy, variant, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // Escape closes the dialog itself; tell the parent so its state matches
      onClose={() => {
        if (open) onClose();
      }}
      // A click on the dialog element itself (not its content) is a click on the backdrop
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`bg-paper p-0 text-ink shadow-lift ${VARIANTS[variant]}`}
    >
      {children}
    </dialog>
  );
}
