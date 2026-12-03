"use client";
import { useState } from "react";
import { cx } from "./ui";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className={cx("press inline-flex h-8 items-center rounded-md border border-line-strong px-2.5 text-[12.5px] hover:bg-raised", className)}
    >
      {done ? "Copied" : label}
    </button>
  );
}
