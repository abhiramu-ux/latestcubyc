import { notFound } from "next/navigation";
import Link from "next/link";
import { requireProfile, isStaff } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Badge, Money, RouteStrip, StageBadge } from "@/components/ui";
import { checkClash, checkDoNotPitch } from "@/lib/domain/safeguards";
import { stageKind } from "@/lib/domain/stages";
import type { Company, Contact, Interaction } from "@/lib/types";
import { ContactList } from "./ContactList";
import { Timeline } from "./Timeline";
import { CompanyEditor } from "./CompanyEditor";
import { Comments } from "./Comments";
import { Deliverables } from "./Deliverables";
import { AuditTrail } from "./AuditTrail";
import { Research } from "./Research";

export default async function CompanyPage({ params }: PageProps<"/companies/[id]">) {
  const { id } = await params;
  const me = await requireProfile();
  const db = await createClient();
  const [{ data: company }, { data: contacts }, { data: interactions }, settings, lists, people] = await Promise.all([
    db.from("companies").select("*").eq("id", id).maybeSingle(),
    db.from("contacts").select("*").eq("company_id", id).order("created_at"),
    db.from("interactions").select("*").eq("company_id", id).order("created_at", { ascending: false }).limit(300),
    getSettings(),
    getLists(),
    getPeople(),
  ]);
  if (!company) notFound();
  const c = company as Company;
  const { data: peers } = await db.from("companies").select("id,name,stage,tier,category").eq("season_id", c.season_id);
  const clashes = checkClash(c, peers ?? [], lists.tiers, lists.categories, lists.stages);
  const banned = checkDoNotPitch(c.name, c.category, lists.keywords, lists.categories);
  const nameOf = Object.fromEntries(people.map((p) => [p.id, p.full_name]));
  const cs = (contacts ?? []) as Contact[];
  const mine = cs.some((x) => x.claimed_by === me.id);
  const canEdit = me.role === "admin" || (isStaff(me) && (mine || c.lead_id === me.id || c.created_by === me.id));
  const closed = stageKind(c.stage, lists.stages) === "closed";
  const committed = closed || c.stage === "Verbally agreed";
  const pendingPay = committed ? Math.max(0, c.agreed_cash - c.cash_received - c.tds) : 0;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href="/companies" className="sign text-[12px] text-ink-3 transition-colors hover:text-ink">← Companies</Link>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[32px] leading-[1.05] font-extrabold md:text-[38px]">{c.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StageBadge stage={c.stage} />
              {c.tier ? <Badge>{c.tier}</Badge> : null}
              {c.category ? <Badge>{c.category}</Badge> : null}
              {c.deal_type === "General Partner" ? <Badge tone="signal">General partner</Badge> : null}
              {c.approval === "needed" ? <Badge tone="warn">Needs lead approval</Badge> : null}
              {c.approval === "approved" ? <Badge tone="good">Approved by lead</Badge> : null}
              {c.retry_next_year ? <Badge tone="signal">Try again next year</Badge> : null}
            </div>
            <p className="mt-2 text-[13px] text-ink-3">
              Lead: <span className="text-ink-2">{c.lead_id ? nameOf[c.lead_id] : "nobody yet"}</span>
              {c.source ? <> · Found via <span className="text-ink-2">{c.source}</span></> : null}
              {c.decline_reason ? <> · Declined: <span className="text-ink-2">{c.decline_reason}</span></> : null}
            </p>
          </div>
          {canEdit ? <CompanyEditor company={c} lists={{ stages: lists.stages.map((s) => s.name), categories: lists.categories.map((x) => x.name), tiers: lists.tiers.map((t) => t.name), dealTypes: lists.dealTypes, sources: lists.leadSources, reasons: lists.declineReasons }} /> : null}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {banned ? <Badge tone="bad" className="self-start">Do-not-pitch match: {banned} (Plan pt 12)</Badge> : null}
          {clashes.map((x) => (
            <Badge key={x.kind} tone="warn" className="self-start">
              {x.kind === "slot_full" ? `${c.tier} slot already taken by ${x.other}` : `${c.category} already signed with ${x.other}`}
            </Badge>
          ))}
        </div>
      </div>

      <section className="panel px-4 pt-4 pb-3 md:px-5" aria-label="Where this deal is on the line">
        <RouteStrip stages={lists.stages.map((s) => s.name)} current={c.stage} />
      </section>

      <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4">
        <Stat label="Quoted" value={c.quoted_cash + c.quoted_inkind} sub={c.quoted_inkind ? `incl. in-kind` : undefined} />
        <Stat label="Agreed" value={c.agreed_cash + c.agreed_inkind} sub={c.agreed_cash + c.agreed_inkind ? `cash ${Math.round((c.agreed_cash / (c.agreed_cash + c.agreed_inkind)) * 100)}%` : undefined} />
        <Stat label="Cash received" value={c.cash_received} sub={c.tds ? `TDS ${c.tds.toLocaleString("en-IN")}` : undefined} />
        <Stat label="Payment pending" value={pendingPay} tone={pendingPay > 0 ? "warn" : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <ContactList
            companyId={c.id}
            contacts={cs}
            meId={me.id}
            role={me.role}
            nameOf={nameOf}
          />
          <Timeline companyId={c.id} initial={(interactions ?? []) as Interaction[]} nameOf={nameOf} contacts={Object.fromEntries(cs.map((x) => [x.id, x.name]))} outcomes={Object.fromEntries(lists.outcomes.map((o) => [o.key, o.label]))} meId={me.id} isAdmin={me.role === "admin"} />
        </div>
        <div className="flex flex-col gap-5">
          {committed ? (
            <Deliverables companyId={c.id} canEdit={isStaff(me)} />
          ) : null}
          <Research research={c.research} notes={c.notes} />
          <Comments companyId={c.id} />
          {me.role !== "member" ? <AuditTrail companyId={c.id} nameOf={nameOf} /> : null}
          <p className="px-1 text-[12px] text-ink-3">
            Payments only by cheque or online transfer to the university account. Never cash, and nothing before the deal is final.
          </p>
          {settings.brochure_link ? (
            <a href={settings.brochure_link} target="_blank" rel="noreferrer" className="px-1 text-[13px] text-signal-text underline">Open brochure</a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: number; sub?: string; tone?: "warn" }) {
  return (
    <div className="bg-surface px-4 py-3">
      <p className="text-[12.5px] font-medium text-ink-3">{label}</p>
      <Money value={value} className={`display mt-1 block text-[22px] leading-none font-extrabold ${tone === "warn" ? "text-warn-text" : ""}`} />
      {sub ? <p className="mt-1 text-[12px] text-ink-3">{sub}</p> : null}
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/companies/[id]">) {
  const { id } = await params;
  const db = await createClient();
  const { data } = await db.from("companies").select("name").eq("id", id).maybeSingle();
  return { title: data?.name ?? "Company" };
}

