"use client";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Field, Input } from "@/components/ui";
import type { Settings } from "@/lib/types";
import { formatLakh } from "@/lib/domain/money";
import { saveSettings } from "./actions";

function Group({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line px-4 py-4 last:border-0 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div>
        <h2 className="sign text-[14px] tracking-[0.06em]">{title}</h2>
        <p className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{sub}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </section>
  );
}

const inr = (n: number) => n.toLocaleString("en-IN");

export function SettingsForm({ s }: { s: Settings }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string; field?: string } | null>(null);
  const [goal, setGoal] = useState(inr(s.goal));
  const [pending, start] = useTransition();
  const err = (f: string) => (msg && !msg.ok && msg.field === f ? msg.text : null);
  const goalNum = Number(goal.replace(/\D/g, ""));

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget));
        start(async () => {
          const r = await saveSettings(v);
          setMsg(r.ok ? { ok: true, text: "Saved. Everyone sees the new numbers now." } : { ok: false, text: r.error, field: r.field });
        });
      }}
    >
      <Group title="Follow-ups" sub="How many days before a call comes back in someone's Follow-ups list.">
        <Field label="After a proposal (days)" hint="Proposal sent, Email sent" error={err("proposal_gap_days")}>
          <Input name="proposal_gap_days" type="number" min={1} max={30} defaultValue={s.proposal_gap_days} className="num" />
        </Field>
        <Field label="After a missed call (days)" hint="Not picked up" error={err("retry_days")}>
          <Input name="retry_days" type="number" min={1} max={14} defaultValue={s.retry_days} className="num" />
        </Field>
        <Field label="Warn when quiet for (days)" hint="A held contact with no activity" error={err("stale_warn_days")}>
          <Input name="stale_warn_days" type="number" min={1} max={60} defaultValue={s.stale_warn_days} className="num" />
        </Field>
        <Field label="Then release after (days)" hint="Contact goes back to everyone" error={err("stale_release_days")}>
          <Input name="stale_release_days" type="number" min={1} max={30} defaultValue={s.stale_release_days} className="num" />
        </Field>
      </Group>

      <Group title="Money" sub="The season goal and what a good week looks like. Amounts in rupees.">
        <Field label="Season goal (₹)" hint={goalNum ? formatLakh(goalNum) : " "} error={err("goal")}>
          <Input name="goal" inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value)} className="num" />
        </Field>
        <Field label="Weekly target (₹)" error={err("weekly_target")}>
          <Input name="weekly_target" inputMode="numeric" defaultValue={inr(s.weekly_target)} className="num" />
        </Field>
        <Field label="Weekly cash at least (₹)" error={err("weekly_min_cash")}>
          <Input name="weekly_min_cash" inputMode="numeric" defaultValue={inr(s.weekly_min_cash)} className="num" />
        </Field>
        <Field label="Cash share of a deal (%)" hint="Below this needs approval" error={err("min_cash_share")}>
          <Input name="min_cash_share" type="number" min={0} max={100} defaultValue={Math.round(s.min_cash_share * 100)} className="num" />
        </Field>
      </Group>

      <Group title="Dates" sub="The campaign runs week by week up to the fest.">
        <Field label="Campaign starts" error={err("campaign_start")}>
          <Input name="campaign_start" type="date" defaultValue={s.campaign_start} />
        </Field>
        <Field label="Campaign weeks" error={err("campaign_weeks")}>
          <Input name="campaign_weeks" type="number" min={1} max={52} defaultValue={s.campaign_weeks} className="num" />
        </Field>
        <Field label="Fest starts" error={err("fest_start")}>
          <Input name="fest_start" type="date" defaultValue={s.fest_start} />
        </Field>
        <Field label="Fest ends" error={err("fest_end")}>
          <Input name="fest_end" type="date" defaultValue={s.fest_end} />
        </Field>
      </Group>

      <Group title="Morning email and brochure" sub="A summary of the day's follow-ups, and the brochure the team shares.">
        <label className="flex h-9 items-center gap-2 self-end text-[13px] text-ink-2">
          <input type="checkbox" name="digest_enabled" defaultChecked={s.digest_enabled} className="size-4 accent-[var(--signal)]" />
          Send the morning email
        </label>
        <Field label="Send at (hour, IST)" hint="Goes out at 8 am. Changing it needs a site update." error={err("digest_hour")}>
          <Input name="digest_hour" type="number" min={0} max={23} defaultValue={s.digest_hour} className="num" />
        </Field>
        <Field label="Brochure link" className="sm:col-span-2" error={err("brochure_link")}>
          <Input name="brochure_link" type="url" defaultValue={s.brochure_link ?? ""} />
        </Field>
      </Group>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-4 py-3">
        {msg ? (
          <p className={msg.ok ? "flex items-center gap-1.5 text-[13px] text-good-text" : "text-[13px] text-bad-text"} role="status">
            {msg.ok ? <Check className="size-4" aria-hidden /> : null}
            {msg.text}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className="press h-9 rounded-md bg-signal px-5 text-[13.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60">
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
