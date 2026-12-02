"use client";
import { useRef, useTransition } from "react";
import { addComment } from "./comment-actions";

export function CommentForm({ companyId }: { companyId: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  return (
    <form
      ref={ref}
      className="mt-3 flex gap-2"
      action={(fd) =>
        start(async () => {
          await addComment(companyId, String(fd.get("body") ?? ""));
          ref.current?.reset();
        })
      }
    >
      <input name="body" required placeholder="Add a comment" className="h-10 flex-1 rounded-md border border-line-strong bg-surface px-3 md:h-9" />
      <button disabled={pending} className="h-10 rounded-md border border-line-strong px-3 text-sm md:h-9">Post</button>
    </form>
  );
}
