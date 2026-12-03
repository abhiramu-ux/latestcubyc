"use client";
import { useState, useTransition } from "react";
import { browserClient } from "@/lib/supabase/client";
import { addDeliverable, removeDeliverable, seedDeliverables, toggleDeliverable } from "./deliverable-actions";

export type DeliverableRow = {
  id: string;
  item: string;
  due_on: string | null;
  done: boolean;
  done_at: string | null;
  photo_path: string | null;
};

export function DeliverableList({ companyId, rows, urls, canEdit }: { companyId: string; rows: DeliverableRow[]; urls: Record<string, string>; canEdit: boolean }) {
  const [pending, start] = useTransition();
  const [item, setItem] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function upload(r: DeliverableRow, file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${companyId}/${r.id}-${Date.now()}.${ext}`;
    const { error } = await browserClient().storage.from("proof").upload(path, file, { upsert: false, contentType: file.type });
    if (error) return setErr(error.message);
    await toggleDeliverable(r.id, true, path);
  }

  if (!rows.length) {
    return canEdit ? (
      <div className="mt-2">
        <p className="text-[13px] text-ink-3">Nothing listed yet.</p>
        <button disabled={pending} onClick={() => start(() => seedDeliverables(companyId))} className="mt-2 h-9 rounded-md border border-line-strong px-3 text-sm">
          Add the usual items for this tier
        </button>
      </div>
    ) : <p className="mt-2 text-[13px] text-ink-3">Nothing listed yet.</p>;
  }

  return (
    <div className="mt-2">
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.id} className="flex items-start gap-2.5 border-t border-line py-2 first:border-0">
            <input
              type="checkbox"
              checked={r.done}
              disabled={!canEdit || pending}
              onChange={(e) => start(() => toggleDeliverable(r.id, e.target.checked))}
              className="mt-0.5 size-[18px]"
              aria-label={r.item}
            />
            <div className="min-w-0 flex-1">
              <p className={r.done ? "text-sm text-ink-3 line-through" : "text-sm"}>{r.item}</p>
              {r.photo_path && urls[r.photo_path] ? (
                <a href={urls[r.photo_path]} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urls[r.photo_path]} alt={`Proof: ${r.item}`} className="mt-1.5 h-16 w-24 rounded border border-line object-cover" />
                </a>
              ) : null}
            </div>
            {canEdit ? (
              <div className="flex shrink-0 items-center gap-2 text-[12px]">
                <label className="cursor-pointer text-signal-text">
                  Photo
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => e.target.files?.[0] && start(() => upload(r, e.target.files![0]))} />
                </label>
                <button onClick={() => start(() => removeDeliverable(r.id))} className="text-ink-3 hover:text-bad-text">Remove</button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {err ? <p className="mt-1 text-[12px] text-bad-text">{err}</p> : null}
      {canEdit ? (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!item.trim()) return;
            start(async () => { await addDeliverable(companyId, item, null); setItem(""); });
          }}
        >
          <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Add an item" className="h-9 flex-1 rounded-md border border-line-strong bg-surface px-3" />
          <button className="h-9 rounded-md border border-line-strong px-3 text-sm">Add</button>
        </form>
      ) : null}
    </div>
  );
}
