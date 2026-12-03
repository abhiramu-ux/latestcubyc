import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { addDays, istDateOf, istTime, shortDay, todayIST } from "@/lib/domain/ist";
import { createClient } from "@/lib/supabase/server";
import { LineMap, StageBadge, cx } from "@/components/ui";
import { StartWork } from "./StartWork";
import { FollowUps } from "./FollowUps";
import { LiveFeed } from "./dashboard/LiveFeed";
import { QuickLog } from "./log/QuickLog";

export const metadata = { title: "Today" };

type Held = { id: string; name: string; last_activity_at: string | null; next_follow_up: string | null; company: { id: string; name: string; stage: string } };

export default async function Home() {
  const me = await requireProfile();
  if (me.role === "faculty") redirect("/dashboard");
  const today = todayIST();
  const weekAgo = addDays(today, -6);
  const db = await createClient();
  const count = { count: "exact" as const, head: true };
  const [att, callsToday, callsWeek, proposals, held, heldCount, present, people, lists, settings] = await Promise.all([
    db.from("attendance").select("started_at").eq("member_id", me.id).eq("day", today).maybeSingle(),
    db.from("interactions").select("id", count).eq("member_id", me.id).eq("kind", "call").eq("happened_on", today),
    db.from("interactions").select("id", count).eq("member_id", me.id).eq("kind", "call").gte("happened_on", weekAgo),
    db.from("interactions").select("id", count).eq("member_id", me.id).eq("outcome_key", "proposal_sent"),
    db
      .from("contacts")
      .select("id,name,last_activity_at,next_follow_up,company:companies!inner(id,name,stage)")
      .eq("claimed_by", me.id)
      .order("last_activity_at", { ascending: false, nullsFirst: false })
      .limit(8),
    db.from("contacts").select("company:companies!inner(stage)").eq("claimed_by", me.id),
    db.from("attendance").select("member_id,started_at").eq("day", today).order("started_at"),
    getPeople(),
    getLists(),
    getSettings(),
  ]);
  const first = me.full_name.split(" ")[0];
  const staff = people.filter((p) => p.role !== "faculty" && p.active);
  const startedAt = new Map((present.data ?? []).map((a) => [a.member_id, a.started_at as string]));
  const heldRows = (held.data ?? []) as unknown as Held[];

  const heldStages = ((heldCount.data ?? []) as unknown as { company: { stage: string } }[]).map((r) => r.company.stage);
  const heldTotal = heldStages.length;
  const n = (...st: string[]) => heldStages.filter((x) => st.includes(x)).length;
  const offLine = n("Declined", "Cold");
  const stops = [
    { label: "Outreach", stage: "Email sent", count: n("Not contacted", "Email sent", "Follow-up 1", "Follow-up 2", "Follow-up 3") },
    { label: "Replied", stage: "Replied", count: n("Replied") },
    { label: "Meeting", stage: "Call or meeting scheduled", count: n("Call or meeting scheduled") },
    { label: "Proposal", stage: "Proposal sent", count: n("Proposal sent") },
    { label: "Negotiation", stage: "Negotiation", count: n("Negotiation") },
    { label: "Agreed", stage: "Verbally agreed", count: n("Verbally agreed") },
    { label: "Signed", stage: "Agreement signed", count: n("Agreement signed", "Payment received") },
  ];
  const stats: [string, number, string][] = [
    ["Calls today", callsToday.count ?? 0, "logged by you"],
    ["Calls this week", callsWeek.count ?? 0, "last 7 days"],
    ["Contacts held", heldTotal, "claimed by you"],
    ["Proposals sent", proposals.count ?? 0, "this season"],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[34px] leading-[1.02] font-extrabold md:text-[40px]">Hi {first}</h1>
          <p className="mt-1 text-[13.5px] text-ink-3">{weekday(today)}, {shortDay(today)}</p>
        </div>
        <StartWork startedAt={att.data?.started_at ?? null} />
      </div>

      <section className="panel overflow-hidden" aria-labelledby="line-h">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {stats.map(([label, value, sub], i) => (
            <div key={label} className={cx("px-4 py-3 md:px-5", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line md:border-t-0", i === 2 && "md:border-l")}>
              <dt className="text-[12.5px] font-medium text-ink-3">{label}</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="display num text-[28px] leading-none font-extrabold">{value}</span>
                <span className="text-[12px] text-ink-3">{sub}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="px-4 pt-4 pb-4 md:px-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="line-h" className="sign text-[13px] text-ink-2">Your contacts on the line</h2>
            <p className="text-[12.5px] text-ink-3">
              {heldTotal === 0 ? "No one claimed yet" : <><span className="num font-semibold text-ink">{heldTotal}</span> held{offLine ? <> · <span className="num">{offLine}</span> off the line</> : null}</>}
            </p>
          </div>
          <LineMap stops={stops} />
        </div>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <QuickLog
            outcomes={lists.outcomes}
            tiers={lists.tiers.filter((t) => t.active).map((t) => t.name)}
            reasons={lists.declineReasons}
            today={today}
            gapDays={settings.proposal_gap_days}
            retryDays={settings.retry_days}
            callsToday={callsToday.count ?? 0}
          />
          <FollowUps memberId={me.id} today={today} />

          <section className="panel">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <h2 className="sign text-[14px] tracking-[0.06em]">Your contacts</h2>
              <Link href="/companies?mine=1" className="text-[12.5px] text-ink-2 hover:text-ink">All of yours</Link>
            </header>
            {heldRows.length === 0 ? (
              <p className="px-4 py-5 text-[13px] text-ink-3">
                You haven&apos;t claimed anyone yet. Search a company in the sidebar, open it, and claim the person you&apos;re calling.
              </p>
            ) : (
              <table className="w-full text-[13px]">
                <thead className="hidden text-left text-[11.5px] text-ink-3 md:table-header-group">
                  <tr className="border-b border-line">
                    <th className="px-4 py-1.5 font-medium">Person</th>
                    <th className="px-2 py-1.5 font-medium">Stage</th>
                    <th className="px-2 py-1.5 font-medium">Last activity</th>
                    <th className="px-4 py-1.5 text-right font-medium">Next follow-up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {heldRows.map((c) => (
                    <tr key={c.id} className="hoverable">
                      <td className="max-w-0 px-4 py-2">
                        <Link href={`/companies/${c.company.id}#c-${c.id}`} className="block truncate font-medium hover:underline">
                          {c.name} <span className="font-normal text-ink-3">· {c.company.name}</span>
                        </Link>
                      </td>
                      <td className="px-2 py-2"><StageBadge stage={c.company.stage} /></td>
                      <td className="hidden px-2 py-2 text-ink-2 md:table-cell">{c.last_activity_at ? shortDay(istDateOf(c.last_activity_at), today) : <span className="text-ink-3">Not yet</span>}</td>
                      <td className={cx("hidden px-4 py-2 text-right md:table-cell", c.next_follow_up && c.next_follow_up < today ? "font-semibold text-bad-text" : "text-ink-2")}>
                        {c.next_follow_up ? shortDay(c.next_follow_up, today) : <span className="text-ink-3">–</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section className="panel">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <h2 className="sign text-[14px] tracking-[0.06em]">Team today</h2>
              <span className="text-[12.5px] text-ink-3">
                <span className="num font-semibold text-ink">{startedAt.size}</span> of <span className="num">{staff.length}</span> started
              </span>
            </header>
            <ul className="divide-y divide-line">
              {staff.map((p) => {
                const at = startedAt.get(p.id);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px]">
                    <span className={cx("truncate", at ? "text-ink" : "text-ink-3")}>{p.full_name}{p.id === me.id ? " (you)" : ""}</span>
                    {at ? (
                      <span className="num shrink-0 text-[12px] text-good-text">In at {istTime(at)}</span>
                    ) : (
                      <span className="shrink-0 text-[12px] text-ink-3">Not started</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          <LiveFeed />
        </div>
      </div>
    </div>
  );
}

function weekday(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
}
