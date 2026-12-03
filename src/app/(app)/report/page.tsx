import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, shortDay, todayIST } from "@/lib/domain/ist";
import { Card, PageHead } from "@/components/ui";
import { formatLakh } from "@/lib/domain/money";
import type { DailyReport } from "@/lib/types";
import { ReportForm } from "./ReportForm";

export const metadata = { title: "Daily report" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const me = await requireRole("admin", "member");
  const sp = await searchParams;
  const today = todayIST();
  const allowed = [today, addDays(today, -1), addDays(today, -2)];
  const day = typeof sp.day === "string" && allowed.includes(sp.day) ? sp.day : today;
  const db = await createClient();
  const [{ data: report }, { count: calls }, { data: recent }] = await Promise.all([
    db.from("daily_reports").select("*").eq("member_id", me.id).eq("day", day).maybeSingle(),
    db.from("interactions").select("id", { count: "exact", head: true }).eq("member_id", me.id).eq("happened_on", day).eq("kind", "call"),
    db.from("daily_reports").select("*").eq("member_id", me.id).order("day", { ascending: false }).limit(10),
  ]);

  return (
    <div>
      <PageHead title="Daily report" sub="What you did today beyond the calls you logged. Faculty see the totals on the dashboard." />
      <div className="mb-5 inline-flex gap-0.5 rounded-[4px] border border-line bg-sunken p-1">
        {allowed.map((d) => (
          <a
            key={d}
            href={`/report?day=${d}`}
            aria-current={d === day ? "page" : undefined}
            className={`press h-9 rounded-lg px-3.5 text-[13.5px] leading-9 font-medium ${d === day ? "bg-surface text-ink shadow-1" : "text-ink-3 hover:text-ink"}`}
          >
            {d === today ? "Today" : shortDay(d)}
          </a>
        ))}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,640px)_minmax(0,1fr)]">
      <ReportForm key={day} day={day} calls={calls ?? 0} initial={(report as DailyReport) ?? null} />

      {recent?.length ? (
        <Card className="reveal overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 sign text-[14px] tracking-[0.06em]">Your recent reports</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[13px]">
              <thead className="border-b border-line bg-sunken text-right text-[12px] text-ink-3">
                <tr>
                  <th className="px-4 py-1.5 text-left font-medium">Day</th>
                  <th className="px-2 font-medium">Emails</th>
                  <th className="px-2 font-medium">Follow-ups</th>
                  <th className="px-2 font-medium">Replies</th>
                  <th className="px-2 font-medium">Meetings</th>
                  <th className="px-4 font-medium">In discussion</th>
                </tr>
              </thead>
              <tbody>
                {(recent as DailyReport[]).map((r) => (
                  <tr key={r.id} className="hoverable num border-b border-line text-right last:border-0">
                    <td className="px-4 py-2 text-left font-sans">{shortDay(r.day, today)}</td>
                    <td className="px-2">{r.emails_sent}</td>
                    <td className="px-2">{r.followups_sent}</td>
                    <td className="px-2">{r.replies}</td>
                    <td className="px-2">{r.meetings}</td>
                    <td className="px-4">{formatLakh(r.discuss_cash + r.discuss_inkind)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="px-4 py-5 text-[13px] text-ink-3">Your saved reports collect here, so you can compare days. Today and the two days before can still be changed.</Card>
      )}
      </div>
    </div>
  );
}
