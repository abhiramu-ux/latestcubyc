import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { cronAuthorized, sendMail } from "@/lib/mail";
import { buildDigest, type DigestItem } from "@/lib/domain/digest";
import { todayIST } from "@/lib/domain/ist";

/** Morning email: each person's overdue and today follow-ups. Runs daily from vercel.json. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return new NextResponse("Unauthorized", { status: 401 });
  const db = adminClient();
  const { data: s } = await db.from("settings").select("digest_enabled,current_season_id").single();
  if (!s?.digest_enabled) return NextResponse.json({ skipped: "morning email is turned off" });
  const today = todayIST();
  const [{ data: people }, { data: due }, { data: tpl }] = await Promise.all([
    db.from("profiles").select("id,full_name,email,role").eq("active", true).eq("digest_opt_in", true).neq("role", "faculty"),
    db
      .from("contacts")
      .select("name,claimed_by,next_follow_up,company:companies!inner(name,stage,season_id)")
      .eq("company.season_id", s.current_season_id)
      .not("claimed_by", "is", null)
      .lte("next_follow_up", today),
    db.from("templates").select("subject,body").eq("kind", "digest").order("position").limit(1).maybeSingle(),
  ]);
  const template = tpl ?? { subject: "Your follow-ups for {date}", body: "Good morning {member_name},\n\nYou have {due_count} follow-ups today and {overdue_count} overdue." };
  const appUrl = process.env.APP_URL ?? "";
  const results: { to: string; sent: boolean; items: number; reason?: string }[] = [];
  for (const p of people ?? []) {
    const items: DigestItem[] = (due ?? [])
      .filter((c) => c.claimed_by === p.id)
      .map((c) => {
        const co = c.company as unknown as { name: string; stage: string };
        return { contact: c.name, company: co.name, stage: co.stage, due: c.next_follow_up as string };
      });
    const mail = buildDigest(template, { name: p.full_name, items, today, appUrl });
    if (!mail) continue;
    try {
      const r = await sendMail(p.email, mail.subject, mail.html, mail.text);
      results.push({ to: p.full_name, sent: r.sent, items: items.length, reason: r.reason });
    } catch (e) {
      results.push({ to: p.full_name, sent: false, items: items.length, reason: e instanceof Error ? e.message : "send failed" });
    }
  }
  return NextResponse.json({ day: today, results });
}
