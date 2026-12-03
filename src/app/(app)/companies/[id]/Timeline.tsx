"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Card, cx } from "@/components/ui";
import { browserClient } from "@/lib/supabase/client";
import { istDateOf, istTime, shortDay } from "@/lib/domain/ist";
import type { Interaction } from "@/lib/types";
import { deleteInteraction, editInteraction } from "../../log/actions";

const KIND: Record<string, string> = { call: "Call", email: "Email", whatsapp: "WhatsApp", meeting: "Meeting", note: "Note" };

export function Timeline({
  companyId,
  initial,
  nameOf,
  contacts,
  outcomes,
  meId,
  isAdmin,
}: {
  companyId: string;
  initial: Interaction[];
  nameOf: Record<string, string>;
  contacts: Record<string, string>;
  outcomes: Record<string, string>;
  meId: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [fresh, setFresh] = useState<string | null>(null);

  // live: when anyone logs on this company, refresh the page data
  useEffect(() => {
    const db = browserClient();
    const ch = db
      .channel(`company-${companyId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "interactions", filter: `company_id=eq.${companyId}` }, (p: { new: unknown }) => {
        const row = p.new as Partial<Interaction>;
        if (row?.member_id && row.member_id !== meId) setFresh(nameOf[row.member_id] ?? "A teammate");
        router.refresh();
      })
      .subscribe();
    return () => {
      db.removeChannel(ch);
    };
  }, [companyId, meId, nameOf, router]);

  return (
    <Card>
      <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
        <h2 className="sign text-[14px] tracking-[0.06em]">History</h2>
        {fresh ? <span className="text-[13px] text-good-text">{fresh} just logged an update</span> : <span className="text-[13px] text-ink-3">Updates live</span>}
      </div>
      {initial.length === 0 ? (
        <p className="px-4 pb-4 text-[13px] text-ink-3">Nothing logged yet.</p>
      ) : (
        <ol className="pb-2">
          {initial.map((i) => (
            <Entry
              key={i.id}
              i={i}
              who={nameOf[i.member_id] ?? "Someone"}
              contact={i.contact_id ? contacts[i.contact_id] : null}
              outcome={i.outcome_key ? outcomes[i.outcome_key] ?? i.outcome_key : null}
              editable={isAdmin || (i.member_id === meId && within24h(i.created_at))}
            />
          ))}
        </ol>
      )}
    </Card>
  );
}

function Entry({ i, who, contact, outcome, editable }: { i: Interaction; who: string; contact: string | null; outcome: string | null; editable: boolean }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(i.notes ?? "");
  const [pending, start] = useTransition();
  return (
    <li className="relative border-t border-line py-3 pr-4 pl-8">
      <span className={cx("hex absolute top-[17px] left-[15px] h-[11px] w-[10px]", i.kind === "note" ? "bg-line-strong" : "bg-signal")} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-sm">
          <span className="font-medium">{who}</span>
          <span className="text-ink-2">
            {" · "}{KIND[i.kind]}{contact ? ` with ${contact}` : ""}
            {outcome ? <> · <span className="font-medium text-ink">{outcome}</span></> : null}
          </span>
        </p>
        <span className="text-[12px] text-ink-3">
          {shortDay(i.happened_on)} {i.created_at && istDateOf(i.created_at) === i.happened_on ? istTime(i.created_at) : ""}
          {i.edited_at ? " · edited" : ""}
        </span>
      </div>
      {edit ? (
        <div className="mt-2 flex flex-col gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-20 rounded-md border border-line-strong bg-surface p-2" />
          <div className="flex gap-2">
            <button disabled={pending} onClick={() => start(async () => { await editInteraction(i.id, text); setEdit(false); router.refresh(); })} className="h-8 rounded-md bg-signal px-3 text-sm text-signal-ink">Save</button>
            <button onClick={() => setEdit(false)} className="h-8 px-2 text-sm text-ink-3">Cancel</button>
          </div>
        </div>
      ) : i.notes ? (
        <p className="mt-1 text-sm whitespace-pre-wrap text-ink-2">{i.notes}</p>
      ) : null}
      {(i.stage_after || i.follow_up_on) && i.kind !== "note" ? (
        <p className="mt-1 text-[12px] text-ink-3">
          {i.stage_after ? `Stage: ${i.stage_after}` : ""}
          {i.follow_up_on ? ` · follow up ${shortDay(i.follow_up_on)}` : ""}
        </p>
      ) : null}
      {editable && !edit ? (
        <div className="mt-1 flex gap-3 text-[12px]">
          <button onClick={() => setEdit(true)} className="text-ink-3 hover:text-ink">Edit</button>
          <button
            onClick={() => start(async () => { if (confirm("Delete this entry?")) { await deleteInteraction(i.id); router.refresh(); } })}
            className="text-ink-3 hover:text-bad-text"
          >
            Delete
          </button>
        </div>
      ) : null}
    </li>
  );
}

function within24h(ts: string) {
  return Date.now() - Date.parse(ts) < 24 * 3600 * 1000;
}
