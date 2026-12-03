"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge, Button, Card, Field, Input, Notice, Select, cx } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { CopyButton } from "@/components/CopyButton";
import { shortDay } from "@/lib/domain/ist";
import type { Contact, Role } from "@/lib/types";
import { addContact, claimContact, releaseContact, updateContact, type DupInfo } from "../actions";

export function ContactList({
  companyId,
  contacts,
  meId,
  role,
  nameOf,
}: {
  companyId: string;
  contacts: Contact[];
  meId: string;
  role: Role;
  nameOf: Record<string, string>;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const staff = role !== "faculty";

  return (
    <Card>
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="sign text-[14px] tracking-[0.06em]">People at this company</h2>
        {staff ? <Button className="h-8" onClick={() => setAdding(true)}>Add person</Button> : null}
      </div>
      {msg ? <div className="px-4 pb-2"><Notice tone="warn">{msg}</Notice></div> : null}
      {contacts.length === 0 ? (
        <p className="px-4 pb-4 text-[13px] text-ink-3">No contacts yet.</p>
      ) : (
        <ul>
          {contacts.map((c) => {
            const mine = c.claimed_by === meId;
            const holder = c.claimed_by ? nameOf[c.claimed_by] : null;
            return (
              <li key={c.id} id={`c-${c.id}`} className="scroll-mt-20 border-t border-line px-4 py-3 target:bg-amber-soft/40">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {c.name}
                      {c.title ? <span className="font-normal text-ink-2"> · {c.title}</span> : null}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-ink-3">
                      {c.phone ? <span className="num">{c.phone}</span> : null}
                      {c.email ? <span className="break-all">{c.email}</span> : null}
                      {c.linkedin ? (
                        <a href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`} target="_blank" rel="noreferrer" className="text-signal-text underline">
                          LinkedIn
                        </a>
                      ) : null}
                    </p>
                  </div>
                  <div className="text-right text-[13px]">
                    {mine ? (
                      <Badge tone="signal">You hold this</Badge>
                    ) : holder ? (
                      <Badge tone="warn">{holder} is in touch</Badge>
                    ) : (
                      <Badge tone="good">Free</Badge>
                    )}
                    {c.next_follow_up ? <p className="mt-1 text-ink-3">Follow up {shortDay(c.next_follow_up)}</p> : null}
                  </div>
                </div>
                {staff ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {mine || role === "admin" ? (
                      <Link href={`/log?contact=${c.id}`} className="inline-flex h-9 items-center rounded-md bg-signal px-3 text-sm font-medium text-signal-ink">Log</Link>
                    ) : !holder ? (
                      <Button
                        variant="primary"
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const r = await claimContact(c.id);
                            setMsg(r.ok ? null : `${r.holder} claimed this person a moment ago.`);
                            router.refresh();
                          })
                        }
                      >
                        Claim
                      </Button>
                    ) : null}
                    {!mine && holder ? (
                      <Link href={`/log?contact=${c.id}&kind=note`} className="inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-sm">Add note</Link>
                    ) : null}
                    {c.phone ? <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-sm">Call</a> : null}
                    {c.email ? <CopyButton text={c.email} label="Copy email" /> : null}
                    {mine || role === "admin" ? (
                      <>
                        <Link href={`/templates?contact=${c.id}`} className="inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-sm">Templates</Link>
                        <Button variant="ghost" onClick={() => setEditing(c)}>Edit</Button>
                        {c.claimed_by ? (
                          <Button variant="ghost" disabled={pending} onClick={() => start(async () => { await releaseContact(c.id); router.refresh(); })}>
                            Release
                          </Button>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add person">
        <ContactForm
          onSave={async (v) => {
            const r = await addContact(companyId, v);
            if (r.ok) { setAdding(false); router.refresh(); return null; }
            return r;
          }}
          canClaim
        />
      </Sheet>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name ?? ""}`}>
        {editing ? (
          <ContactForm
            key={editing.id}
            initial={editing}
            onSave={async (v) => {
              const r = await updateContact(editing.id, v);
              if (r.ok) { setEditing(null); router.refresh(); return null; }
              return { ok: false, error: r.error };
            }}
          />
        ) : null}
      </Sheet>
    </Card>
  );
}

const LEVELS = ["Founder", "C-suite", "Head / Director", "Manager", "Executive", "Other"];

function ContactForm({
  initial,
  onSave,
  canClaim,
}: {
  initial?: Contact;
  onSave: (v: Record<string, unknown>) => Promise<null | { ok: false; error?: string; duplicates?: DupInfo[] }>;
  canClaim?: boolean;
}) {
  const [res, setRes] = useState<null | { ok: false; error?: string; duplicates?: DupInfo[] }>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const v: Record<string, unknown> = Object.fromEntries(fd);
        v.claim = fd.get("claim") === "on";
        start(async () => setRes(await onSave(v)));
      }}
    >
      <Field label="Name"><Input name="name" defaultValue={initial?.name} required autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Job title"><Input name="title" defaultValue={initial?.title ?? ""} /></Field>
        <Field label="Level">
          <Select name="level" defaultValue={initial?.level ?? ""}>
            <option value="">–</option>
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Phone"><Input name="phone" type="tel" defaultValue={initial?.phone ?? ""} /></Field>
      <Field label="Email"><Input name="email" type="email" defaultValue={initial?.email ?? ""} /></Field>
      <Field label="LinkedIn URL"><Input name="linkedin" defaultValue={initial?.linkedin ?? ""} /></Field>
      {canClaim ? (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="claim" defaultChecked className="size-4" /> I&apos;m handling this person</label>
      ) : null}
      {res?.duplicates?.length ? (
        <Notice tone="warn">
          {res.duplicates.map((d) => (
            <span key={d.id} className="block">
              Same {d.by} as <Link className="font-medium underline" href={`/companies/${d.companyId}#c-${d.id}`}>{d.label}</Link>
              {d.holder ? `, held by ${d.holder}` : ", free to claim"}.
            </span>
          ))}
        </Notice>
      ) : null}
      {res?.error ? <Notice tone="bad">{res.error}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending} className={cx("mt-1")}>{pending ? "Saving…" : "Save"}</Button>
    </form>
  );
}
