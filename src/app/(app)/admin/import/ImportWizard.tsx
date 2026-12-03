"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { cx } from "@/components/ui";
import { FIELDS, guessMapping, type FieldKey, type ImportRecord, type Planned } from "@/lib/import/plan";
import { commitImport, previewImport, readSpreadsheet, undoImport, type Sheet } from "./actions";

const sel = "h-8 w-full rounded-md border border-line-strong bg-sunken px-2 text-[12.5px] text-ink focus:border-signal focus:outline-none";
type Tab = "fresh" | "duplicate" | "conflict";

export function ImportWizard({ staff, meId }: { staff: { id: string; name: string }[]; meId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<string>("");
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [si, setSi] = useState(0);
  const [map, setMap] = useState<Record<string, FieldKey | null>>({});
  const [claim, setClaim] = useState<string>("");
  const [plan, setPlan] = useState<Planned | null>(null);
  const [tab, setTab] = useState<Tab>("fresh");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const sheet = sheets[si];

  const records = useMemo<ImportRecord[]>(() => {
    if (!sheet) return [];
    return sheet.rows.map((row) => {
      const r: Record<string, string | null> = {};
      for (const [h, k] of Object.entries(map)) if (k && row[h] !== null && row[h] !== undefined && r[k] == null) r[k] = String(row[h]);
      return { company: r.company ?? "", ...r } as ImportRecord;
    });
  }, [sheet, map]);
  const hasCompany = Object.values(map).includes("company");

  function chooseSheet(i: number, list = sheets) {
    setSi(i);
    setMap(guessMapping(list[i].headers));
    setPlan(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="panel">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <span className="grid size-7 place-items-center rounded-md bg-signal text-[12px] font-bold text-signal-ink">1</span>
          <h2 className="sign text-[14px] tracking-[0.06em]">Choose the file</h2>
        </header>
        <form
          className="flex flex-wrap items-center gap-3 px-4 py-3"
          onChange={(e) => {
            const input = e.target as unknown as HTMLInputElement;
            const f = input.files?.[0];
            if (!f) return;
            const fd = new FormData();
            fd.set("file", f);
            setMsg(null);
            setPlan(null);
            start(async () => {
              const r = await readSpreadsheet(fd);
              if (!r.ok) return setMsg({ ok: false, text: r.error });
              setFile(f.name);
              setSheets(r.sheets);
              chooseSheet(0, r.sheets);
            });
          }}
        >
          <label className="press inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-signal px-4 text-[13px] font-semibold text-signal-ink hover:brightness-105">
            <Upload className="size-4" aria-hidden />
            {file ? "Choose another file" : "Choose a file"}
            <input type="file" name="file" accept=".xlsx,.csv" className="sr-only" />
          </label>
          {pending && !sheets.length ? <span className="text-[13px] text-ink-3">Reading…</span> : null}
          {file ? (
            <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
              <FileSpreadsheet className="size-4 text-ink-3" aria-hidden />{file}
            </span>
          ) : (
            <span className="text-[13px] text-ink-3">.xlsx or .csv, up to 5,000 rows a sheet. Title rows above the headers are skipped.</span>
          )}
        </form>
        {msg && !msg.ok && !sheets.length ? <p className="border-t border-line px-4 py-2.5 text-[13px] text-bad-text">{msg.text}</p> : null}
      </section>

      {sheet ? (
        <section className="panel">
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <span className="grid size-7 place-items-center rounded-md bg-signal text-[12px] font-bold text-signal-ink">2</span>
            <h2 className="sign text-[14px] tracking-[0.06em]">Match the columns</h2>
            {sheets.length > 1 ? (
              <select value={si} onChange={(e) => chooseSheet(Number(e.target.value))} className={cx(sel, "ml-auto w-auto")} aria-label="Sheet">
                {sheets.map((s, i) => <option key={s.sheet} value={i}>{s.sheet} ({s.rows.length} rows)</option>)}
              </select>
            ) : (
              <span className="ml-auto num text-[12.5px] text-ink-3">{sheet.rows.length} rows</span>
            )}
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[12.5px]">
              <thead className="border-b border-line bg-sunken text-left text-ink-3">
                <tr>
                  {sheet.headers.map((h) => (
                    <th key={h} className="min-w-[140px] px-2 py-2 align-top font-medium">
                      <span className="mb-1 block truncate">{h}</span>
                      <select value={map[h] ?? ""} onChange={(e) => { setMap({ ...map, [h]: (e.target.value || null) as FieldKey | null }); setPlan(null); }} className={cx(sel, map[h] && "border-signal text-signal-text")}>
                        <option value="">Skip</option>
                        {(Object.keys(FIELDS) as FieldKey[]).map((k) => <option key={k} value={k}>{FIELDS[k]}</option>)}
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sheet.rows.slice(0, 5).map((r, i) => (
                  <tr key={i}>
                    {sheet.headers.map((h) => <td key={h} className={cx("max-w-[220px] truncate px-2 py-1.5", map[h] ? "text-ink" : "text-ink-3")}>{r[h] ?? ""}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
            <label className="flex items-center gap-2 text-[13px] text-ink-2">
              Give the new people to
              <select value={claim} onChange={(e) => { setClaim(e.target.value); setPlan(null); }} className={cx(sel, "w-[180px]")}>
                <option value="">Nobody (anyone can claim)</option>
                {staff.map((p) => <option key={p.id} value={p.id}>{p.id === meId ? `${p.name} (me)` : p.name}</option>)}
              </select>
            </label>
            {!hasCompany ? <span className="text-[13px] text-warn-text">Pick which column is the Company.</span> : null}
            <button
              type="button"
              disabled={!hasCompany || pending}
              onClick={() => start(async () => { const r = await previewImport(records, claim || null); if (r.ok) { setPlan(r.plan); setTab("fresh"); setMsg(null); } else setMsg({ ok: false, text: r.error }); })}
              className="press ml-auto h-9 rounded-md border border-line-strong bg-raised px-4 text-[13px] font-medium hover:bg-line disabled:opacity-50"
            >
              {pending && !plan ? "Checking…" : "Check for duplicates"}
            </button>
          </div>
        </section>
      ) : null}

      {plan ? (
        <section className="panel">
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <span className="grid size-7 place-items-center rounded-md bg-signal text-[12px] font-bold text-signal-ink">3</span>
            <h2 className="sign text-[14px] tracking-[0.06em]">Check and import</h2>
            <span className="text-[12.5px] text-ink-3">{plan.newCompanies.length} new companies{plan.fills.length ? `, ${plan.fills.length} existing ones get missing details filled` : ""}{plan.skipped ? `, ${plan.skipped} ${plan.skipped === 1 ? "row" : "rows"} without a company skipped` : ""}</span>
          </header>
          <nav className="flex gap-1 border-b border-line px-2 py-2">
            {([["fresh", "New", plan.fresh.length], ["duplicate", "Already on the site", plan.duplicate.length], ["conflict", "Held by someone else", plan.conflict.length]] as [Tab, string, number][]).map(([id, label, n]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={cx("press inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px]", tab === id ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-ink-3 hover:text-ink")}>
                {label} <span className="num text-ink-3">{n}</span>
              </button>
            ))}
          </nav>
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full text-[12.5px]">
              <tbody className="divide-y divide-line">
                {(plan[tab] as (ImportRecord & { match?: string; reason?: string })[]).slice(0, 200).map((r, i) => (
                  <tr key={i}>
                    <td className="px-4 py-1.5 font-medium">{r.company}</td>
                    <td className="px-2 py-1.5 text-ink-2">{r.person ?? ""}</td>
                    <td className="num px-2 py-1.5 text-ink-3">{r.phone ?? r.email ?? ""}</td>
                    <td className="px-4 py-1.5 text-right text-ink-3">{r.match ?? r.reason ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!plan[tab].length ? <p className="px-4 py-4 text-[13px] text-ink-3">None.</p> : null}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-4 py-3">
            <span className="text-[12.5px] text-ink-3">Only the New rows are added. Duplicates and conflicts are left as they are.</span>
            <button
              type="button"
              disabled={pending || (!plan.fresh.length && !plan.fills.length)}
              onClick={() => start(async () => {
                const r = await commitImport(records, claim || null, file);
                setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
                if (r.ok) { setPlan(null); setSheets([]); setFile(""); router.refresh(); }
              })}
              className="press h-9 rounded-md bg-signal px-5 text-[13.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-50"
            >
              {pending ? "Importing…" : `Import ${plan.fresh.length} ${plan.fresh.length === 1 ? "row" : "rows"}`}
            </button>
          </div>
        </section>
      ) : null}

      {msg && (msg.ok || sheets.length) ? (
        <p className={cx("rounded-md border px-3 py-2 text-[13px]", msg.ok ? "border-good/30 bg-good-soft text-good-text" : "border-bad/30 bg-bad-soft text-bad-text")} role="status">{msg.text}</p>
      ) : null}
    </div>
  );
}

export function UndoButton({ id }: { id: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (msg) return <span className="text-[12px] text-ink-3">{msg}</span>;
  return sure ? (
    <span className="flex items-center gap-2 text-[12.5px]">
      Remove what this upload added?
      <button type="button" disabled={pending} onClick={() => start(async () => { const r = await undoImport(id); setMsg(r.ok ? r.message : r.error); router.refresh(); })} className="press h-8 rounded-md bg-bad px-2.5 font-semibold text-white">Undo upload</button>
      <button type="button" onClick={() => setSure(false)} className="h-8 px-1 text-ink-3 hover:text-ink">Keep</button>
    </span>
  ) : (
    <button type="button" onClick={() => setSure(true)} className="press h-8 rounded-md border border-line-strong px-3 text-[12.5px] text-ink-2 hover:bg-raised">Undo</button>
  );
}
