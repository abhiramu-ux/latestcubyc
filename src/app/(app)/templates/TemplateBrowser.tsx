"use client";
import { useMemo, useState } from "react";
import { Mail, Phone } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { cx } from "@/components/ui";
import { fillTemplate, firstName, type TemplateVars } from "@/lib/domain/templates";

export type Tpl = { id: string; name: string; kind: "email" | "script"; subject: string | null; body: string };
const field = "h-9 w-full rounded-md border border-line-strong bg-sunken px-3 text-[13px] text-ink focus:border-signal focus:outline-none";

export function TemplateBrowser({ templates, vars }: { templates: Tpl[]; vars: TemplateVars }) {
  const [id, setId] = useState(templates[0]?.id ?? "");
  const [person, setPerson] = useState("");
  const [company, setCompany] = useState("");
  const [to, setTo] = useState("");
  const t = templates.find((x) => x.id === id);
  const all: TemplateVars = { ...vars, contact_first_name: firstName(person), company };
  const subject = useMemo(() => (t?.subject ? fillTemplate(t.subject, all) : ""), [t, person, company]); // eslint-disable-line react-hooks/exhaustive-deps
  const body = useMemo(() => (t ? fillTemplate(t.body, all) : ""), [t, person, company]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!templates.length) return <p className="panel px-4 py-5 text-[13px] text-ink-3">No templates yet. An admin adds them in Admin, Templates.</p>;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ul className="overflow-hidden panel">
        {templates.map((x) => (
          <li key={x.id} className="border-b border-line last:border-0">
            <button type="button" onClick={() => setId(x.id)} aria-current={x.id === id} className={cx("flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13.5px]", x.id === id ? "bg-raised font-medium" : "text-ink-2 hover:bg-raised/60")}>
              {x.kind === "email" ? <Mail className="size-4 shrink-0 text-ink-3" aria-hidden /> : <Phone className="size-4 shrink-0 text-ink-3" aria-hidden />}
              {x.name}
            </button>
          </li>
        ))}
      </ul>

      {t ? (
        <section className="panel">
          <div className="grid gap-2 border-b border-line p-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2">Person<input value={person} onChange={(e) => setPerson(e.target.value)} className={field} /></label>
            <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2">Company<input value={company} onChange={(e) => setCompany(e.target.value)} className={field} /></label>
            {t.kind === "email" ? (
              <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-2">Their email<input value={to} onChange={(e) => setTo(e.target.value)} inputMode="email" className={field} /></label>
            ) : null}
          </div>
          {t.kind === "email" ? (
            <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
              <span className="text-[12px] text-ink-3">Subject</span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{subject}</span>
              <CopyButton text={subject} label="Copy subject" />
            </div>
          ) : null}
          <pre className="max-h-[420px] overflow-auto px-4 py-3 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink">{body}</pre>
          <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3">
            <CopyButton text={body} label={t.kind === "email" ? "Copy body" : "Copy script"} />
            {t.kind === "email" ? (
              <a
                href={`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
                className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-signal px-3 text-[12.5px] font-semibold text-signal-ink hover:brightness-105"
              >
                <Mail className="size-3.5" aria-hidden />Open in email
              </a>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
