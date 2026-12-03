import { requireProfile } from "@/lib/auth";
import { getPeople } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { addDays, istTime, todayIST } from "@/lib/domain/ist";
import { cx } from "@/components/ui";
import { ExportMenu } from "@/components/ExportMenu";

export const metadata = { title: "Attendance" };

const DAYS = 14;

export default async function AttendancePage() {
  await requireProfile();
  const today = todayIST();
  const from = addDays(today, -(DAYS - 1));
  const db = await createClient();
  const [people, att, calls] = await Promise.all([
    getPeople(),
    db.from("attendance").select("member_id,day,started_at").gte("day", from),
    db.from("interactions").select("member_id,happened_on").eq("kind", "call").gte("happened_on", from).limit(20000),
  ]);
  const staff = people.filter((p) => p.role !== "faculty" && p.active);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, -i));
  const start = new Map((att.data ?? []).map((a) => [`${a.member_id}|${a.day}`, a.started_at as string]));
  const callCount = new Map<string, number>();
  for (const c of calls.data ?? []) {
    const k = `${c.member_id}|${c.happened_on}`;
    callCount.set(k, (callCount.get(k) ?? 0) + 1);
  }
  const daysIn = (id: string) => days.filter((d) => start.has(`${id}|${d}`)).length;
  const callsOf = (id: string) => days.reduce((n, d) => n + (callCount.get(`${id}|${d}`) ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Attendance</h1>
          <p className="mt-0.5 text-[13px] text-ink-3">When each person tapped Start work, and how many calls they logged. Last {DAYS} days.</p>
        </div>
        <ExportMenu dataset="attendance" />
      </div>

      <div className="overflow-x-auto panel">
        <table className="w-full min-w-[900px] text-[12.5px]">
          <thead className="border-b border-line bg-sunken text-ink-3">
            <tr>
              <th className="sticky left-0 z-[1] bg-sunken px-4 py-2 text-left font-medium">Person</th>
              <th className="px-2 py-2 text-right font-medium">Days</th>
              <th className="px-2 py-2 text-right font-medium">Calls</th>
              {days.map((d) => {
                const dt = new Date(`${d}T00:00:00Z`);
                const sun = dt.getUTCDay() === 0;
                return (
                  <th key={d} className={cx("px-1.5 py-2 text-center font-medium", sun && "text-ink-3/60", d === today && "text-ink")}>
                    <span className="block text-[10.5px]">{dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}</span>
                    <span className="num">{dt.getUTCDate()}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {staff.map((p) => (
              <tr key={p.id}>
                <td className="sticky left-0 z-[1] bg-surface px-4 py-2 font-medium whitespace-nowrap">{p.full_name}</td>
                <td className="num px-2 py-2 text-right">{daysIn(p.id)}</td>
                <td className="num px-2 py-2 text-right">{callsOf(p.id)}</td>
                {days.map((d) => {
                  const s = start.get(`${p.id}|${d}`);
                  const n = callCount.get(`${p.id}|${d}`) ?? 0;
                  return (
                    <td key={d} className="px-1 py-1.5 text-center">
                      {s ? (
                        <span className="inline-flex flex-col rounded-md bg-good-soft px-1.5 py-0.5 leading-tight text-good-text" title={`Started ${istTime(s)}, ${n} calls`}>
                          <span className="num text-[11px]">{istTime(s).replace(/\s?[ap]m$/i, "")}</span>
                          <span className="num text-[10.5px] text-good-text/80">{n} {n === 1 ? "call" : "calls"}</span>
                        </span>
                      ) : n ? (
                        <span className="num text-[11px] text-ink-2">{n} calls</span>
                      ) : (
                        <span className="text-ink-3/50">–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {staff.length === 0 ? <p className="px-4 py-5 text-[13px] text-ink-3">Add the team in Admin, Team, and their days show here.</p> : null}
      </div>
    </div>
  );
}
