import Link from "next/link";
import { headers } from "next/headers";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { DATASETS, FEEDABLE } from "@/lib/datasets";
import { createClient } from "@/lib/supabase/server";
import { CopyButton } from "@/components/CopyButton";
import { FeedButtons } from "./FeedButtons";

export const metadata = { title: "Google Sheets feeds" };

export default async function FeedsPage() {
  await requireRole("admin");
  const db = await createClient();
  const { data } = await db.from("feed_tokens").select("id,dataset,token,created_at").eq("revoked", false).order("created_at");
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const isLocal = /localhost|127\.0\.0\.1/.test(origin);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Google Sheets feeds</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">
          Paste a formula into cell A1 of a Google Sheet and it stays in step with the site, refreshing about once an hour. Anyone with the link can read that list, so share the sheet, not the link. Contacts are never offered, because they carry personal phone numbers.
        </p>
      </div>
      {isLocal ? (
        <p className="rounded-md border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn-text">
          Feeds only work once the site is online. Google can&apos;t reach this computer, so make them after the site goes live.
        </p>
      ) : null}
      <ul className="divide-y divide-line overflow-hidden panel">
        {FEEDABLE.map((ds) => {
          const feeds = (data ?? []).filter((f) => f.dataset === ds);
          return (
            <li key={ds} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex-1 text-[14px] font-medium">{DATASETS[ds]}</span>
                <FeedButtons dataset={ds} />
              </div>
              {feeds.map((f) => {
                const formula = `=IMPORTDATA("${origin}/api/feed/${f.token}")`;
                return (
                  <div key={f.id} className="mt-2 flex flex-wrap items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-md border border-line bg-sunken px-2.5 py-1.5 font-mono text-[12px] text-ink-2">{formula}</code>
                    <CopyButton text={formula} label="Copy formula" />
                    <FeedButtons dataset={ds} revokeId={f.id} />
                  </div>
                );
              })}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
