"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Native <dialog>: bottom sheet on phones, centred panel on larger screens. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-auto rounded-t-[6px] border border-line-strong bg-surface p-0 text-ink backdrop:bg-[#070914]/60 sm:m-auto sm:rounded-[6px] ${wide ? "sm:max-w-[720px]" : "sm:max-w-[460px]"}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
        <h2 className="sign text-[14px] tracking-[0.06em]">{title}</h2>
        <button onClick={onClose} className="-mr-1 rounded px-2 py-1 text-[13px] text-ink-3 hover:text-ink" aria-label="Close">
          Close
        </button>
      </div>
      <div className="pb-safe p-4">{children}</div>
    </dialog>
  );
}
