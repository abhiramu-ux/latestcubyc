"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button, Card, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { checkDoNotPitch } from "@/lib/domain/safeguards";
import type { Category } from "@/lib/types";
import { addCompany, checkContactDuplicates, type DupInfo } from "../actions";

export function NewCompanyForm({
  categories,
  tiers,
  dealTypes,
  sources,
  keywords,
}: {
  categories: Category[];
  tiers: string[];
  dealTypes: string[];
  sources: string[];
  keywords: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dups, setDups] = useState<DupInfo[]>([]);
  const [contactDups, setContactDups] = useState<DupInfo[]>([]);
  const [pending, start] = useTransition();
  const banned = useMemo(() => (name.trim() ? checkDoNotPitch(name, category || null, keywords, categories) : null), [name, category, keywords, categories]);

  async function checkPerson(form: HTMLFormElement) {
    const fd = new FormData(form);
    const r = await checkContactDuplicates({
      name: String(fd.get("c_name") ?? ""),
      phone: String(fd.get("c_phone") ?? ""),
      email: String(fd.get("c_email") ?? ""),
      linkedin: String(fd.get("c_linkedin") ?? ""),
    });
    setContactDups(r);
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const g = (k: string) => String(fd.get(k) ?? "");
        const contact = g("c_name").trim()
          ? { name: g("c_name"), title: g("c_title"), phone: g("c_phone"), email: g("c_email"), linkedin: g("c_linkedin"), claim: true }
          : undefined;
        setError(null);
        start(async () => {
          const r = await addCompany(
            { name: g("name"), category: g("category"), deal_type: g("deal_type"), tier: g("tier"), source: g("source"), notes: g("notes") },
            contact,
          );
          if (r.ok) router.push(`/companies/${r.id}`);
          else if (r.duplicates) setDups(r.duplicates);
          else setError(r.error ?? "Could not save.");
        });
      }}
    >
      <Card className="flex flex-col gap-3 p-4">
        <Field label="Company name">
          <Input name="name" value={name} onChange={(e) => { setName(e.target.value); setDups([]); }} required autoFocus />
        </Field>
        {banned ? (
          <Notice tone="bad">
            Matches the do-not-pitch list (<strong>{banned}</strong>, Plan pt 12). Check with the team lead before calling.
          </Notice>
        ) : null}
        {dups.length ? (
          <Notice tone="warn">
            Already in the site:{" "}
            {dups.map((d) => (
              <Link key={d.id} href={`/companies/${d.companyId}`} className="font-medium underline">
                {d.label}
              </Link>
            ))}
            {dups[0].holder ? ` (lead: ${dups[0].holder})` : " (no lead yet)"}. Open it and add your contact there.
          </Notice>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <Select name="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">–</option>
              {categories.map((c) => <option key={c.name}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Deal type">
            <Select name="deal_type" defaultValue="Sponsorship">
              {dealTypes.map((d) => <option key={d}>{d}</option>)}
            </Select>
          </Field>
          <Field label="Package / tier (if known)">
            <Select name="tier" defaultValue="">
              <option value="">–</option>
              {tiers.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="How we found them">
            <Select name="source" defaultValue="">
              <option value="">–</option>
              {sources.map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Notes"><Textarea name="notes" rows={2} className="min-h-16" /></Field>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div>
          <h2 className="sign text-[14px] tracking-[0.06em]">First contact person</h2>
          <p className="text-[13px] text-ink-3">Optional. They&apos;ll be claimed by you.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><Input name="c_name" /></Field>
          <Field label="Job title"><Input name="c_title" /></Field>
          <Field label="Phone"><Input name="c_phone" type="tel" onBlur={(e) => checkPerson(e.currentTarget.form!)} /></Field>
          <Field label="Email"><Input name="c_email" type="email" onBlur={(e) => checkPerson(e.currentTarget.form!)} /></Field>
          <Field label="LinkedIn URL" className="sm:col-span-2"><Input name="c_linkedin" onBlur={(e) => checkPerson(e.currentTarget.form!)} /></Field>
        </div>
        {contactDups.length ? (
          <Notice tone="warn">
            {contactDups.map((d) => (
              <span key={d.id} className="block">
                Same {d.by} as <Link href={`/companies/${d.companyId}#c-${d.id}`} className="font-medium underline">{d.label}</Link>
                {d.holder ? `, held by ${d.holder}` : ", free to claim"}.
              </span>
            ))}
          </Notice>
        ) : null}
      </Card>

      {error ? <Notice tone="bad">{error}</Notice> : null}
      <div className="flex gap-2">
        <Button variant="primary" type="submit" disabled={pending || dups.length > 0}>{pending ? "Saving…" : "Save company"}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}
