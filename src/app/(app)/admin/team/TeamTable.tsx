"use client";
import { useState, useTransition } from "react";
import { Badge, Button, Card, Field, Input, Notice, Select, Textarea, cx } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { CopyButton } from "@/components/CopyButton";
import { ROLE_GROUPS, parseBulk, suggestPassword } from "@/lib/domain/team";
import { daysBetween, shortDay } from "@/lib/domain/ist";
import type { Profile } from "@/lib/types";
import { createMember, createMembers, removeMember, resetPassword, restoreMember, updateMember, type BulkResult, type TeamResult } from "./actions";
import { CredList } from "./CredList";

type Mode = { kind: "add" } | { kind: "bulk" } | { kind: "edit"; p: Profile } | { kind: "reset"; p: Profile } | { kind: "remove"; p: Profile } | null;

export function TeamTable({
  people,
  held,
  lastDay,
  today,
  meId,
}: {
  people: Profile[];
  held: Record<string, number>;
  lastDay: Record<string, string>;
  today: string;
  meId: string;
}) {
  const [mode, setMode] = useState<Mode>(null);
  const [result, setResult] = useState<TeamResult | null>(null);
  const [pending, start] = useTransition();
  const close = () => {
    setMode(null);
    setResult(null);
  };
  const run = (fn: () => Promise<TeamResult>) =>
    start(async () => {
      const r = await fn();
      setResult(r);
    });
  const staff = people.filter((p) => p.active && p.role !== "faculty" && p.id);

  return (
    <>
      <div className="mb-3 flex justify-end gap-2">
        <Button onClick={() => setMode({ kind: "bulk" })}>Add many</Button>
        <Button variant="primary" onClick={() => setMode({ kind: "add" })}>Add person</Button>
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="hidden border-b border-line bg-sunken text-left text-[12px] text-ink-3 md:table-header-group">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-2 py-2 font-medium">Role</th>
              <th className="px-2 py-2 font-medium">Phone</th>
              <th className="px-2 py-2 text-right font-medium">Contacts held</th>
              <th className="px-2 py-2 font-medium">Last started work</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id} className={cx("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 last:border-0 md:table-row md:p-0", !p.active && "opacity-60")}>
                <td className="w-full md:w-auto md:px-4 md:py-3">
                  <div className="font-medium">{p.full_name}{p.id === meId ? <span className="font-normal text-ink-3"> (you)</span> : null}</div>
                  <div className="text-[13px] text-ink-3">{p.email}</div>
                </td>
                <td className="md:px-2 md:py-3">
                  <Badge tone={p.role === "admin" ? "signal" : p.role === "faculty" ? "amber" : "neutral"}>{p.role}</Badge>
                  {p.role_group ? <span className="ml-1.5 text-[13px] text-ink-3">{p.role_group}</span> : null}
                  {!p.active ? <Badge tone="bad" className="ml-1.5">removed</Badge> : null}
                </td>
                <td className="num text-[13px] text-ink-2 md:px-2 md:py-3">{p.phone ?? ""}</td>
                <td className="num text-[13px] md:px-2 md:py-3 md:text-right">
                  <span className="md:hidden text-ink-3">Holds </span>{held[p.id] ?? 0}
                </td>
                <td className="text-[13px] text-ink-2 md:px-2 md:py-3">
                  {p.role === "faculty" ? "" : lastDay[p.id] ? (daysBetween(lastDay[p.id], today) === 0 ? "Today" : shortDay(lastDay[p.id], today)) : "Never"}
                </td>
                <td className="ml-auto md:px-4 md:py-3 md:text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" className="h-8 px-2" onClick={() => setMode({ kind: "edit", p })}>Edit</Button>
                    <Button variant="ghost" className="h-8 px-2" onClick={() => setMode({ kind: "reset", p })}>Reset password</Button>
                    {p.active ? (
                      p.id !== meId ? <Button variant="ghost" className="h-8 px-2 text-bad-text" onClick={() => setMode({ kind: "remove", p })}>Remove</Button> : null
                    ) : (
                      <Button variant="ghost" className="h-8 px-2" disabled={pending} onClick={() => run(() => restoreMember(p.id))}>Restore</Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Sheet open={mode?.kind === "add" || mode?.kind === "edit"} onClose={close} title={mode?.kind === "edit" ? `Edit ${mode.p.full_name}` : "Add person"}>
        {mode?.kind === "add" || mode?.kind === "edit" ? (
          <PersonForm
            key={mode.kind === "edit" ? mode.p.id : "new"}
            person={mode.kind === "edit" ? mode.p : null}
            pending={pending}
            result={result}
            onSubmit={(v) => run(() => (mode.kind === "edit" ? updateMember(mode.p.id, v) : createMember(v)))}
            onDone={close}
          />
        ) : null}
      </Sheet>

      <Sheet open={mode?.kind === "bulk"} onClose={close} title="Add many people" wide>
        {mode?.kind === "bulk" ? <BulkForm onDone={close} /> : null}
      </Sheet>

      <Sheet open={mode?.kind === "reset"} onClose={close} title="Reset password">
        {mode?.kind === "reset" ? (
          <ResetForm p={mode.p} pending={pending} result={result} onSubmit={(pw) => run(() => resetPassword(mode.p.id, pw))} onDone={close} />
        ) : null}
      </Sheet>

      <Sheet open={mode?.kind === "remove"} onClose={close} title={mode?.kind === "remove" ? `Remove ${mode.p.full_name}` : ""}>
        {mode?.kind === "remove" ? (
          <RemoveForm
            p={mode.p}
            n={held[mode.p.id] ?? 0}
            staff={staff.filter((s) => s.id !== mode.p.id)}
            pending={pending}
            result={result}
            onSubmit={(to) => run(() => removeMember(mode.p.id, to))}
            onDone={close}
          />
        ) : null}
      </Sheet>
    </>
  );
}

function Outcome({ result, onDone }: { result: TeamResult | null; onDone: () => void }) {
  if (!result) return null;
  if (!result.ok) return <Notice tone="bad">{result.error}</Notice>;
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="good">{result.message}</Notice>
      {result.cred ? (
        <CredList list={[result.cred]} />
      ) : result.password ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-sunken px-3 py-2">
          <span className="num text-sm">{result.password}</span>
          <CopyButton text={result.password} label="Copy password" />
        </div>
      ) : null}
      <Button onClick={onDone}>Done</Button>
    </div>
  );
}

function PersonForm({
  person,
  pending,
  result,
  onSubmit,
  onDone,
}: {
  person: Profile | null;
  pending: boolean;
  result: TeamResult | null;
  onSubmit: (v: Record<string, string>) => void;
  onDone: () => void;
}) {
  const [pw] = useState(() => suggestPassword());
  if (result?.ok) return <Outcome result={result} onDone={onDone} />;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
      }}
    >
      <Field label="Full name"><Input name="fullName" defaultValue={person?.full_name} required /></Field>
      <Field label="Email (used to sign in)"><Input name="email" type="email" defaultValue={person?.email} required /></Field>
      <Field label="Phone"><Input name="phone" type="tel" defaultValue={person?.phone ?? ""} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Access">
          <Select name="role" defaultValue={person?.role ?? "member"}>
            <option value="member">Team member</option>
            <option value="admin">Admin</option>
            <option value="faculty">Faculty (view only)</option>
          </Select>
        </Field>
        <Field label="Role group">
          <Select name="roleGroup" defaultValue={person?.role_group ?? ""}>
            <option value="">–</option>
            {ROLE_GROUPS.map((g) => <option key={g}>{g}</option>)}
          </Select>
        </Field>
      </div>
      {!person ? (
        <Field label="Starting password" hint="You'll see it again after saving, with a login card and spreadsheet to send them.">
          <Input name="password" defaultValue={pw} required minLength={8} className="num" />
        </Field>
      ) : null}
      {result && !result.ok ? <Notice tone="bad">{result.error}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending} className="mt-1">
        {pending ? "Saving…" : person ? "Save changes" : "Create login"}
      </Button>
    </form>
  );
}

function ResetForm({ p, pending, result, onSubmit, onDone }: { p: Profile; pending: boolean; result: TeamResult | null; onSubmit: (pw: string) => void; onDone: () => void }) {
  const [pw, setPw] = useState(() => suggestPassword());
  if (result?.ok) return <Outcome result={result} onDone={onDone} />;
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); onSubmit(pw); }}>
      <p className="text-sm text-ink-2">Set a new password for {p.full_name}. Their current sessions keep working until they sign out.</p>
      <Field label="New password"><Input value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} className="num" /></Field>
      {result && !result.ok ? <Notice tone="bad">{result.error}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Set password"}</Button>
    </form>
  );
}

function RemoveForm({ p, n, staff, pending, result, onSubmit, onDone }: {
  p: Profile; n: number; staff: Profile[]; pending: boolean; result: TeamResult | null; onSubmit: (to: string | null) => void; onDone: () => void;
}) {
  const [to, setTo] = useState("");
  if (result?.ok) return <Outcome result={result} onDone={onDone} />;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-2">
        {p.full_name} will be signed out and can&apos;t sign in again. Everything they logged stays under their name. You can restore them later.
      </p>
      {n > 0 ? (
        <Field label={`They hold ${n} contact${n > 1 ? "s" : ""}. Give them to`}>
          <Select value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Nobody – release to the pool</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </Select>
        </Field>
      ) : null}
      {result && !result.ok ? <Notice tone="bad">{result.error}</Notice> : null}
      <Button variant="danger" disabled={pending} onClick={() => onSubmit(to || null)}>{pending ? "Removing…" : `Remove ${p.full_name}`}</Button>
    </div>
  );
}

function BulkForm({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [role, setRole] = useState("member");
  const [group, setGroup] = useState("");
  const [res, setRes] = useState<BulkResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { rows, errors } = parseBulk(text);

  if (res) {
    return (
      <div className="flex flex-col gap-3">
        {res.created.length ? <Notice tone="good">{res.created.length} login{res.created.length > 1 ? "s" : ""} made. Each person has their own password.</Notice> : null}
        {res.failed.length ? (
          <Notice tone="bad">
            <p className="font-semibold">{res.failed.length} not made:</p>
            <ul className="mt-1 list-disc pl-4">
              {res.failed.map((f) => <li key={f.email}>{f.fullName} ({f.email}): {f.error}</li>)}
            </ul>
          </Notice>
        ) : null}
        {res.created.length ? <CredList list={res.created} /> : null}
        <Button onClick={onDone}>Done</Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setErr(null);
        start(async () => {
          const r = await createMembers(rows, role, group);
          if ("error" in r) setErr(r.error);
          else setRes(r);
        });
      }}
    >
      <Field label="People, one per line" hint="Name, email, phone (phone is optional). Paste rows straight from Excel or Google Sheets. A password is made for each person.">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} required className="num text-[13px]" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Access for all of them">
          <Select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="member">Team member</option>
            <option value="admin">Admin</option>
            <option value="faculty">Faculty (view only)</option>
          </Select>
        </Field>
        <Field label="Role group">
          <Select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">–</option>
            {ROLE_GROUPS.map((g) => <option key={g}>{g}</option>)}
          </Select>
        </Field>
      </div>
      {text.trim() ? (
        <p className="text-[13px] text-ink-2">
          <span className="num font-semibold text-ink">{rows.length}</span> {rows.length === 1 ? "person" : "people"} ready
          {errors.length ? <span className="text-bad-text"> · {errors.length} line{errors.length > 1 ? "s" : ""} skipped</span> : null}
        </p>
      ) : null}
      {errors.length ? (
        <ul className="list-disc pl-5 text-[12.5px] text-bad-text">
          {errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}
          {errors.length > 8 ? <li>and {errors.length - 8} more</li> : null}
        </ul>
      ) : null}
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending || rows.length === 0} className="mt-1">
        {pending ? "Making logins…" : rows.length ? `Create ${rows.length} login${rows.length > 1 ? "s" : ""}` : "Create logins"}
      </Button>
    </form>
  );
}
