import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { istDateOf, shortDay } from "@/lib/domain/ist";
import { CommentForm } from "./CommentForm";

export async function Comments({ companyId }: { companyId: string }) {
  const db = await createClient();
  const { data } = await db
    .from("comments")
    .select("id,body,created_at,author:profiles(full_name,role)")
    .eq("company_id", companyId)
    .order("created_at");
  const rows = (data ?? []) as unknown as { id: string; body: string; created_at: string; author: { full_name: string; role: string } }[];
  return (
    <Card className="p-4">
      <h2 className="sign text-[14px] tracking-[0.06em]">Comments</h2>
      <p className="text-[12px] text-ink-3">Visible to the team and faculty.</p>
      <ul className="mt-2 flex flex-col gap-3">
        {rows.map((c) => (
          <li key={c.id} className="text-sm">
            <p className="text-[12px] text-ink-3">
              <span className="font-medium text-ink-2">{c.author.full_name}</span>
              {c.author.role === "faculty" ? " (faculty)" : ""} · {shortDay(istDateOf(c.created_at))}
            </p>
            <p className="whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
      </ul>
      <CommentForm companyId={companyId} />
    </Card>
  );
}
