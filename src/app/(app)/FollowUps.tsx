import Link from "next/link";
import { Card, Empty, StageBadge, cx } from "@/components/ui";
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

export async function FollowUps({ memberId, today }: { memberId: string; today: string }) {
  const db = await createClient();
  const { data } = await db
    .from("contacts")
    .select("id,name,title,phone,email,next_follow_up,company:companies!inner(id,name,stage)")
    .eq("claimed_by", memberId)
    .not("next_follow_up", "is", null);
  const rows = (data ?? []) as unknown as Row[];
  const ids = rows.map((r) => r.id);

  const last = new Map<string, { notes: string | null; outcome_key: string | null; created_at: string }>();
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
  const total = b.overdue.length + b.today.length;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
          <h2 className="text-[15px] font-semibold">Follow-ups</h2>
          <p className="text-[13px] text-ink-3">
            {total === 0 ? "Nothing due" : `${total} due${b.overdue.length ? `, ${b.overdue.length} overdue` : ""}`}
          </p>
        </div>
        {b.overdue.length + b.today.length === 0 ? (
          <Empty title="You're clear for today">
            Find a company with the search box, or <Link href="/companies" className="text-navy underline">browse companies</Link>.
          </Empty>
        ) : (
          <ul>
            {[...b.overdue, ...b.today].map((r) => (
              <FollowRow key={r.id} r={r} today={today} last={last.get(r.id)} proposal={proposalOn.get(r.id)} />
            ))}
          </ul>
        )}
      </Card>
      {b.upcoming.length ? (
        <Card>
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-[15px] font-semibold">Coming up this week</h2>
          </div>
          <ul>
            {b.upcoming.map((r) => (
              <FollowRow key={r.id} r={r} today={today} last={last.get(r.id)} proposal={proposalOn.get(r.id)} />
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

function FollowRow({
  r,
  today,
  last,
  proposal,
}: {
  r: Row;
  today: string;
  last?: { notes: string | null; outcome_key: string | null; created_at: string };
  proposal?: string;
}) {
  const late = daysBetween(r.next_follow_up!, today);
  const when =
    late > 0 ? `${late} day${late > 1 ? "s" : ""} overdue` : late === 0 ? "Today" : shortDay(r.next_follow_up!, today);
  return (
    <li className="border-t border-line px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/companies/${r.company.id}#c-${r.id}`} className="block truncate text-[15px] font-medium hover:underline">
            {r.name} <span className="font-normal text-ink-2">· {r.company.name}</span>
          </Link>
          <p className="mt-0.5 truncate text-[13px] text-ink-3">
            {proposal ? `Proposal sent ${daysBetween(proposal, today)} days ago` : r.title ?? ""}
            {last ? ` · last: ${last.notes || last.outcome_key} (${shortDay(istDateOf(last.created_at), today)})` : ""}
          </p>
        </div>
        <span className={cx("shrink-0 text-[13px] font-medium", late > 0 ? "text-bad" : late === 0 ? "text-ink" : "text-ink-3")}>
          {when}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StageBadge stage={r.company.stage} />
        <span className="flex-1" />
        {r.phone ? (
          <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-sm">
            Call
          </a>
        ) : null}
        {r.email ? <CopyButton text={r.email} label="Copy email" /> : null}
        <Link href={`/log?contact=${r.id}`} className="inline-flex h-9 items-center rounded-md bg-navy px-3 text-sm font-medium text-navy-ink">
          Log
        </Link>
      </div>
    </li>
  );
}
