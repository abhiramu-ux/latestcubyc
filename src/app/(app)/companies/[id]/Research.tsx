import { Card } from "@/components/ui";
import { formatINR } from "@/lib/domain/money";

const LABELS: Record<string, string> = {
  quote_to_ask: "Quote to ask",
  why: "Why target them",
  activation: "What they'd do at the fest",
  pitch_angle: "Pitch angle",
  marketing_signal: "Marketing signal",
  recent_raise: "Recent raise",
  raise_date: "Raise date",
  lead_investor: "Lead investor",
  team_size: "Team size",
  partnership_type: "Partnership type",
  watch_outs: "Watch-outs",
  founded: "Founded",
  hq: "HQ",
  source_url: "Source",
};

export function Research({ research, notes }: { research: Record<string, unknown>; notes: string | null }) {
  const entries = Object.entries(research ?? {}).filter(([, v]) => v !== null && v !== "" && v !== undefined);
  if (!entries.length && !notes) return null;
  return (
    <Card className="p-4">
      <h2 className="sign text-[14px] tracking-[0.06em]">Background</h2>
      <dl className="mt-2 flex flex-col gap-2 text-sm">
        {entries.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-ink-3">{LABELS[k] ?? k}</dt>
            <dd className={k === "watch_outs" ? "text-warn-text" : "text-ink-2"}>
              {k === "quote_to_ask" && typeof v === "number" ? formatINR(v) : k === "source_url" ? (
                <a href={String(v)} target="_blank" rel="noreferrer" className="break-all text-signal-text underline">{String(v)}</a>
              ) : String(v)}
            </dd>
          </div>
        ))}
        {notes ? (
          <div>
            <dt className="text-[12px] text-ink-3">Notes</dt>
            <dd className="whitespace-pre-wrap text-ink-2">{notes}</dd>
          </div>
        ) : null}
      </dl>
    </Card>
  );
}
