import { requireRole } from "@/lib/auth";
import { getLists, getPeople } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { istTime, todayIST } from "@/lib/domain/ist";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { LogForm, type LogTarget } from "./LogForm";
import { QuickLog } from "./QuickLog";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Log a call" };

const KIND_LABEL: Record<string, string> = { email: "Email", whatsapp: "WhatsApp", meeting: "Meeting", note: "Note" };

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const me = await requireRole("admin", "member");
  const sp = await searchParams;
  const contactId = typeof sp.contact === "string" ? sp.contact : null;
  const companyId = typeof sp.company === "string" ? sp.company : null;
  const KINDS = ["call", "email", "whatsapp", "meeting", "note"] as const;
  const kind = KINDS.find((k) => k === sp.kind) ?? "call";
  const reply = sp.reply === "1"; // they answered a WhatsApp message
  const db = await createClient();
  const [lists, people, settings] = await Promise.all([getLists(), getPeople(), getSettings()]);

  let target: LogTarget | null = null;
  if (contactId) {
    const { data } = await db
      .from("contacts")
      .select("id,name,title,phone,claimed_by,company:companies!inner(id,name,stage,tier,quoted_cash,quoted_inkind)")
      .eq("id", contactId)
      .maybeSingle();
    if (data) {
      const d = data as unknown as { id: string; name: string; title: string | null; phone: string | null; claimed_by: string | null; company: LogTarget["company"] };
      target = { company: d.company, contact: { id: d.id, name: d.name, title: d.title, phone: d.phone, holder: d.claimed_by ? people.find((p) => p.id === d.claimed_by)?.full_name ?? null : null, mine: d.claimed_by === me.id } };
    }
  } else if (companyId) {
    const { data } = await db.from("companies").select("id,name,stage,tier,quoted_cash,quoted_inkind").eq("id", companyId).maybeSingle();
    if (data) target = { company: data as LogTarget["company"], contact: null };
  }

  const [{ data: att }, { data: mine }] = await Promise.all([
    db.from("attendance").select("id").eq("member_id", me.id).eq("day", todayIST()).maybeSingle(),
    db
      .from("interactions")
      .select("id,kind,outcome_key,notes,created_at,company:companies(id,name),contact:contacts(id,name)")
      .eq("member_id", me.id)
      .eq("happened_on", todayIST())
      .order("created_at", { ascending: false })
      .limit(40),
  ]);
  const label = Object.fromEntries(lists.outcomes.map((o) => [o.key, o.label]));
  type Mine = { id: string; kind: string; outcome_key: string | null; notes: string | null; created_at: string; company: { id: string; name: string } | null; contact: { id: string; name: string } | null };
  const log = (mine ?? []) as unknown as Mine[];
  // Replied / Update buttons only on each person's newest entry
  const newest = new Set(log.filter((l, i) => l.contact && log.findIndex((x) => x.contact?.id === l.contact!.id) === i).map((l) => l.id));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,620px)_minmax(0,1fr)]">
      <div className="min-w-0">
      {target ? <h1 className="mb-3 text-[22px] leading-tight font-bold">{reply ? "Log their reply" : kind === "note" ? "Add a note" : "Log a call"}</h1> : null}
      {!target ? (
        <QuickLog
          outcomes={lists.outcomes}
          tiers={lists.tiers.filter((t) => t.active).map((t) => t.name)}
          reasons={lists.declineReasons}
          today={todayIST()}
          gapDays={settings.proposal_gap_days}
          retryDays={settings.retry_days}
          callsToday={log.filter((l) => l.kind === "call").length}
        />
      ) : (
      <LogForm
        target={target}
        initialKind={kind}
        reply={reply}
        outcomes={lists.outcomes}
        tiers={lists.tiers.filter((t) => t.active).map((t) => t.name)}
        reasons={lists.declineReasons}
        isAdmin={me.role === "admin"}
        startedWork={!!att}
        today={todayIST()}
      />
      )}
      </div>
      <section className="panel lg:sticky lg:top-6">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="sign text-[14px] tracking-[0.06em]">Your log today</h2>
          <span className="text-[12.5px] text-ink-3"><span className="num font-semibold text-ink">{log.filter((l) => l.kind === "call").length}</span> calls · <span className="num">{log.length}</span> entries</span>
        </header>
        {log.length === 0 ? (
          <p className="px-4 py-5 text-[13px] text-ink-3">Each call you log today lands here, newest first, so you can see where you are in your list.</p>
        ) : (
          <ul className="max-h-[70vh] divide-y divide-line overflow-auto">
            {log.map((l) => (
              <li key={l.id} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 px-4 py-2.5 text-[13px]">
                <span className="num pt-px text-[12px] text-ink-3">{istTime(l.created_at)}</span>
                <div className="min-w-0">
                  <p className="truncate">
                    {l.contact ? <span className="font-medium">{l.contact.name}</span> : null}
                    {l.company ? <>{l.contact ? <span className="text-ink-3"> · </span> : null}<Link href={`/companies/${l.company.id}`} className="text-ink-2 hover:underline">{l.company.name}</Link></> : null}
                  </p>
                  <p className="truncate text-[12.5px] text-ink-3">
                    {l.kind !== "call" ? <span className="text-ink-2">{KIND_LABEL[l.kind] ?? l.kind} · </span> : null}
                    {l.outcome_key ? label[l.outcome_key] ?? l.outcome_key : null}{l.notes ? `${l.outcome_key ? " · " : ""}${l.notes}` : ""}
                  </p>
                  {l.contact && newest.has(l.id) ? (
                    <div className="mt-1.5 flex gap-1.5">
                      <Link href={`/log?contact=${l.contact.id}&kind=whatsapp&reply=1`} className="press inline-flex h-7 items-center gap-1 rounded-md border border-line-strong px-2 text-[12px] font-medium text-ink hover:bg-raised">
                        <MessageCircle className="size-3.5" aria-hidden /> Replied
                      </Link>
                      <Link href={`/log?contact=${l.contact.id}`} className="press inline-flex h-7 items-center rounded-md px-2 text-[12px] text-ink-3 hover:bg-raised hover:text-ink">
                        Update
                      </Link>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
