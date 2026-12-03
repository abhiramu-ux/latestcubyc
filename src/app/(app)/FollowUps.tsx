import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { StageBadge, cx } from "@/components/ui";
import { bucketFollowUps } from "@/lib/domain/followups";
import { daysBetween, istDateOf, shortDay } from "@/lib/domain/ist";
import { createClient } from "@/lib/supabase/server";
import { CopyButton } from "@/components/CopyButton";

type Row = {
  id: string;
  name: string;
  title: string | null;
  phone: string | null;
  email: string | null;
  next_follow_up: string | null;
  company: { id: string; name: string; stage: string };
};
type Last = { notes: string | null; outcome_key: string | null; created_at: string };

export async function FollowUps({ memberId, today }: { memberId: string; today: string }) {
  const db = await createClient();
  const { data } = await db
    .from("contacts")
    .select("id,name,title,phone,email,next_follow_up,company:companies!inner(id,name,stage)")
    .eq("claimed_by", memberId)
    .not("next_follow_up", "is", null);
  const rows = (data ?? []) as unknown as Row[];
  const ids = rows.map((r) => r.id);

  const last = new Map<string, Last>();
  const proposalOn = new Map<string, string>();
  if (ids.length) {
    const { data: ints } = await db
      .from("interactions")
      .select("contact_id,notes,outcome_key,created_at,happened_on")
      .in("contact_id", ids)
      .order("created_at", { ascending: false });
    for (const i of ints ?? []) {
      if (!last.has(i.contact_id)) last.set(i.contact_id, i);
      if (i.outcome_key === "proposal_sent" && !proposalOn.has(i.contact_id)) proposalOn.set(i.contact_id, i.happened_on);
    }
  }

  const b = bucketFollowUps(rows, today);
  const groups: [string, Row[], string][] = [
    ["Overdue", b.overdue, "text-bad-text"],
    ["Today", b.today, "text-ink"],
    ["Later this week", b.upcoming, "text-ink-3"],
  ];
  const due = b.overdue.length + b.today.length;

  return (
    <section className="panel">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="sign text-[14px] tracking-[0.06em]">Follow-ups</h2>
        <p className="text-[12.5px] text-ink-3">
          {due === 0 ? "Nothing due today" : (
            <>
              <span className="num font-semibold text-ink">{due}</span> due
              {b.overdue.length ? <>, <span className="num font-semibold text-bad-text">{b.overdue.length}</span> overdue</> : null}
            </>
          )}
        </p>
      </header>
      {rows.length === 0 || due + b.upcoming.length === 0 ? (
        <div className="px-4 py-5 text-[13px] text-ink-3">
          No follow-ups set. They appear here when you log a call that needs one, like a proposal sent or a call back.{" "}
          <Link href="/companies" className="text-ink underline">Open companies</Link>
        </div>
      ) : (
        groups.map(([label, list, cls]) =>
          list.length ? (
            <div key={label}>
              <p className={cx("bg-sunken px-4 py-1.5 text-[11.5px] font-semibold", cls)}>
                {label} <span className="num font-normal text-ink-3">{list.length}</span>
              </p>
              <ul className="divide-y divide-line">
                {list.map((r) => <FollowRow key={r.id} r={r} today={today} last={last.get(r.id)} proposal={proposalOn.get(r.id)} />)}
              </ul>
            </div>
          ) : null,
        )
      )}
    </section>
  );
}

function FollowRow({ r, today, last, proposal }: { r: Row; today: string; last?: Last; proposal?: string }) {
  const late = daysBetween(r.next_follow_up!, today);
  const when = late > 0 ? `${late}d late` : late === 0 ? "Today" : shortDay(r.next_follow_up!, today);
  const context = proposal
    ? `Proposal sent ${daysBetween(proposal, today)}d ago`
    : last
      ? `${last.notes || last.outcome_key} · ${shortDay(istDateOf(last.created_at), today)}`
      : r.title ?? "";
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-2.5 md:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1fr)_64px_auto]">
      <div className="min-w-0">
        <Link href={`/companies/${r.company.id}#c-${r.id}`} className="block truncate text-[13.5px] font-medium hover:underline">
          {r.name} <span className="font-normal text-ink-3">· {r.company.name}</span>
        </Link>
      </div>
      <span className={cx("num text-right text-[12.5px] font-semibold md:order-4", late > 0 ? "text-bad-text" : late === 0 ? "text-ink" : "text-ink-3")}>{when}</span>
      <span className="md:order-2"><StageBadge stage={r.company.stage} /></span>
      <p className="col-span-2 truncate text-[12.5px] text-ink-3 md:order-3 md:col-span-1">{context}</p>
      <div className="col-span-2 flex items-center gap-1.5 md:order-5 md:col-span-1">
        {r.phone ? (
          <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="press inline-flex h-8 items-center gap-1 rounded-md border border-line-strong px-2.5 text-[12.5px] hover:bg-raised" aria-label={`Call ${r.name}`}>
            <Phone className="size-3.5" aria-hidden /> Call
          </a>
        ) : null}
        {r.email ? <CopyButton text={r.email} label="Copy email" /> : null}
        {last && (last.outcome_key === "not_picked" || last.outcome_key === "no_reply") ? (
          <Link href={`/log?contact=${r.id}&kind=whatsapp&reply=1`} className="press inline-flex h-8 items-center gap-1 rounded-md border border-line-strong px-2.5 text-[12.5px] hover:bg-raised">
            <MessageCircle className="size-3.5" aria-hidden /> Replied
          </Link>
        ) : null}
        <Link href={`/log?contact=${r.id}`} className="press inline-flex h-8 items-center rounded-md bg-signal px-2.5 text-[12.5px] font-semibold text-signal-ink">
          Log
        </Link>
      </div>
    </li>
  );
}
