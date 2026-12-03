import Link from "next/link";
import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { DeliverableList, type DeliverableRow } from "./DeliverableList";

export async function Deliverables({ companyId, canEdit }: { companyId: string; canEdit: boolean }) {
  const db = await createClient();
  const { data } = await db.from("deliverables").select("*").eq("company_id", companyId).order("created_at");
  const rows = (data ?? []) as DeliverableRow[];
  const paths = rows.map((r) => r.photo_path).filter(Boolean) as string[];
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data: signed } = await db.storage.from("proof").createSignedUrls(paths, 3600);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
  }
  const done = rows.filter((r) => r.done).length;
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="sign text-[14px] tracking-[0.06em]">What we promised</h2>
        <span className="num text-[13px] text-ink-3">{done}/{rows.length} done</span>
      </div>
      <DeliverableList companyId={companyId} rows={rows} urls={urls} canEdit={canEdit} />
      {rows.length ? (
        <Link href={`/companies/${companyId}/report`} className="mt-3 inline-block text-[13px] text-signal-text underline">Fulfilment report</Link>
      ) : null}
    </Card>
  );
}
