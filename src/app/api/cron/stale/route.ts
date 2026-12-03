import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { cronAuthorized, sendMail } from "@/lib/mail";
import { staleActions } from "@/lib/domain/stale";
import { daysBetween, istDateOf, todayIST } from "@/lib/domain/ist";

/** Warn about held contacts that went quiet; release them if they stay quiet. Runs daily from vercel.json. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return new NextResponse("Unauthorized", { status: 401 });
  const db = adminClient();
  const { data: s } = await db.from("settings").select("stale_warn_days,stale_release_days,current_season_id").single();
  if (!s) return NextResponse.json({ error: "no settings" }, { status: 500 });
  const today = todayIST();
  const { data: rows } = await db
    .from("contacts")
    .select("id,name,claimed_by,claimed_at,last_activity_at,stale_warned_at,company:companies!inner(id,name,season_id)")
    .eq("company.season_id", s.current_season_id)
    .not("claimed_by", "is", null)
    .limit(20000);
  const contacts = rows ?? [];
  const { warn, release } = staleActions(contacts, today, s);
  const { data: people } = await db.from("profiles").select("id,full_name,email");
  const person = new Map((people ?? []).map((p) => [p.id as string, p]));
  const byId = new Map(contacts.map((c) => [c.id, c]));
  const now = new Date().toISOString();

  if (warn.length) await db.from("contacts").update({ stale_warned_at: now }).in("id", warn);
  for (const id of release) {
    const c = byId.get(id)!;
    const co = c.company as unknown as { id: string; name: string };
    const quiet = daysBetween(istDateOf(c.last_activity_at ?? c.claimed_at!), today);
    await db.from("contacts").update({ claimed_by: null, claimed_at: null, stale_warned_at: null, next_follow_up: null }).eq("id", id);
    await db.from("interactions").insert({
      season_id: s.current_season_id, company_id: co.id, contact_id: id, member_id: c.claimed_by, kind: "note",
      notes: `Released after ${quiet} days without activity`, happened_on: today,
    });
  }

  // one email per holder listing their warnings and releases
  const mails: { to: string; sent: boolean }[] = [];
  for (const [holder, p] of person) {
    const w = warn.map((id) => byId.get(id)!).filter((c) => c.claimed_by === holder);
    const r = release.map((id) => byId.get(id)!).filter((c) => c.claimed_by === holder);
    if (!w.length && !r.length) continue;
    const line = (c: (typeof contacts)[number]) => `<li>${c.name} · ${(c.company as unknown as { name: string }).name}</li>`;
    const html = `<div style="font-family:Arial,sans-serif;font-size:14px">${
      w.length ? `<p>No calls logged for ${s.stale_warn_days} days on these. Log a call in the next ${s.stale_release_days} days to keep them:</p><ul>${w.map(line).join("")}</ul>` : ""
    }${r.length ? `<p>Released for anyone to call, after a long gap:</p><ul>${r.map(line).join("")}</ul>` : ""}</div>`;
    try {
      const res = await sendMail(p.email as string, "Contacts going quiet", html);
      mails.push({ to: p.full_name as string, sent: res.sent });
    } catch {
      mails.push({ to: p.full_name as string, sent: false });
    }
  }
  return NextResponse.json({ day: today, warned: warn.length, released: release.length, mails });
}
