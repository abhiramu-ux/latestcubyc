import { daysBetween, shortDay } from "./ist";

export type DigestItem = { contact: string; company: string; stage: string; due: string };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

/** One person's morning email: overdue first, then today. Null when nothing is due. */
export function buildDigest(
  tpl: { subject: string | null; body: string },
  o: { name: string; items: DigestItem[]; today: string; appUrl: string },
): { subject: string; text: string; html: string } | null {
  if (!o.items.length) return null;
  const items = [...o.items].sort((a, b) => a.due.localeCompare(b.due));
  const overdue = items.filter((i) => i.due < o.today).length;
  const vars = {
    member_name: o.name.split(" ")[0],
    date: shortDay(o.today),
    due_count: String(items.length - overdue),
    overdue_count: String(overdue),
  };
  const when = (d: string) => (d < o.today ? `${daysBetween(d, o.today)} ${daysBetween(d, o.today) === 1 ? "day" : "days"} late` : "today");
  const intro = fill(tpl.body, vars);
  const text = `${intro}\n\n${items.map((i) => `- ${i.contact}, ${i.company} (${i.stage}), ${when(i.due)}`).join("\n")}\n\n${o.appUrl}`;
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #e5e5e5"><b>${esc(i.contact)}</b> · ${esc(i.company)}<br><span style="color:#666;font-size:13px">${esc(i.stage)}</span></td><td style="padding:6px 0 6px 12px;border-bottom:1px solid #e5e5e5;text-align:right;white-space:nowrap;color:${i.due < o.today ? "#c0392b" : "#333"}">${when(i.due)}</td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:560px">${esc(intro).replace(/\n/g, "<br>")}<table style="width:100%;border-collapse:collapse;margin-top:12px">${rows}</table>${o.appUrl ? `<p style="margin-top:16px"><a href="${esc(o.appUrl)}" style="color:#111">Open the sponsorship desk</a></p>` : ""}</div>`;
  return { subject: fill(tpl.subject ?? "Your follow-ups for {date}", vars), text, html };
}
