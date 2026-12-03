"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Mail, Phone, Plus } from "lucide-react";
import { cx } from "@/components/ui";
import { fillTemplate, PLACEHOLDERS, type TemplateVars } from "@/lib/domain/templates";
import { deleteTemplate, saveTemplate } from "./actions";

export type EditTpl = { id: string; name: string; kind: "email" | "script"; subject: string | null; body: string };
const field = "w-full rounded-md border border-line-strong bg-sunken px-3 text-[13px] text-ink focus:border-signal focus:outline-none";
const BLANK = { id: "", name: "", kind: "email" as const, subject: "", body: "" };

export function TemplateEditor({ templates, me }: { templates: EditTpl[]; me: TemplateVars }) {
  const router = useRouter();
  const [cur, setCur] = useState<EditTpl>(templates[0] ?? BLANK);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const pick = (t: EditTpl) => { setCur(t); setMsg(null); setSure(false); };
  const insert = (k: string) => setCur({ ...cur, body: `${cur.body}{${k}}` });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="overflow-hidden panel">
        <ul>
          {templates.map((t) => (
            <li key={t.id} className="border-b border-line">
              <button type="button" onClick={() => pick(t)} className={cx("flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13.5px]", t.id === cur.id ? "bg-raised font-medium" : "text-ink-2 hover:bg-raised/60")}>
                {t.kind === "email" ? <Mail className="size-4 shrink-0 text-ink-3" aria-hidden /> : <Phone className="size-4 shrink-0 text-ink-3" aria-hidden />}
                {t.name}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => pick(BLANK)} className="flex w-full items-center gap-2 px-3 py-2.5 text-[13px] text-signal-text hover:bg-raised/60">
          <Plus className="size-4" aria-hidden />New template
        </button>
      </div>

      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveTemplate(cur.id || null, cur);
            setMsg(r.ok ? { ok: true, text: "Saved. The team sees it now." } : { ok: false, text: r.error });
            if (r.ok && r.id) { setCur({ ...cur, id: r.id }); router.refresh(); }
          });
        }}
      >
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2">
            Name
            <input value={cur.name} onChange={(e) => setCur({ ...cur, name: e.target.value })} className={cx(field, "h-9")} />
          </label>
          <div className="flex flex-col gap-1 text-[12px] font-medium text-ink-2">
            Kind
            <div className="flex gap-1">
              {(["email", "script"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={cur.kind === k} onClick={() => setCur({ ...cur, kind: k })} className={cx("press h-9 rounded-md border px-3 text-[13px]", cur.kind === k ? "border-signal bg-signal font-semibold text-signal-ink" : "border-line-strong text-ink-2 hover:bg-raised")}>
                  {k === "email" ? "Email" : "Call script"}
                </button>
              ))}
            </div>
          </div>
          {cur.kind === "email" ? (
            <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2 sm:col-span-2">
              Subject
              <input value={cur.subject ?? ""} onChange={(e) => setCur({ ...cur, subject: e.target.value })} className={cx(field, "h-9")} />
            </label>
          ) : null}
          <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2 sm:col-span-2">
            Message
            <textarea value={cur.body} onChange={(e) => setCur({ ...cur, body: e.target.value })} rows={10} className={cx(field, "py-2 leading-relaxed")} />
          </label>
          <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
            <span className="text-[12px] text-ink-3">Insert</span>
            {PLACEHOLDERS.map((k) => (
              <button key={k} type="button" onClick={() => insert(k)} className="press h-7 rounded-md border border-line-strong px-2 font-mono text-[11.5px] text-ink-2 hover:bg-raised">
                {`{${k}}`}
              </button>
            ))}
          </div>
        </div>
        <div className="border-b border-line px-4 py-3">
          <p className="mb-1.5 text-[12px] font-medium text-ink-3">Preview, as the team sees it before they fill in the person and company</p>
          {cur.kind === "email" && cur.subject ? <p className="mb-1 text-[13.5px] font-medium">{fillTemplate(cur.subject, me)}</p> : null}
          <pre className="max-h-[260px] overflow-auto font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-ink-2">{fillTemplate(cur.body, me) || " "}</pre>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          {cur.id ? (
            sure ? (
              <span className="flex items-center gap-2 text-[13px] text-bad-text">
                Delete this template for everyone?
                <button type="button" onClick={() => start(async () => { const r = await deleteTemplate(cur.id); if (r.ok) { pick(templates.find((t) => t.id !== cur.id) ?? BLANK); router.refresh(); } })} className="press h-8 rounded-md bg-bad px-2.5 font-semibold text-white">Delete</button>
                <button type="button" onClick={() => setSure(false)} className="h-8 px-2 text-ink-3 hover:text-ink">Keep</button>
              </span>
            ) : (
              <button type="button" onClick={() => setSure(true)} className="h-8 text-[13px] text-ink-3 hover:text-bad-text">Delete</button>
            )
          ) : null}
          <span className="ml-auto flex items-center gap-3">
            {msg ? <span className={cx("text-[13px]", msg.ok ? "text-good-text" : "text-bad-text")} role="status">{msg.text}</span> : null}
            <button type="submit" disabled={pending} className="press h-9 rounded-md bg-signal px-5 text-[13.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60">
              {pending ? "Saving…" : cur.id ? "Save changes" : "Add template"}
            </button>
          </span>
        </div>
      </form>
    </div>
  );
}
