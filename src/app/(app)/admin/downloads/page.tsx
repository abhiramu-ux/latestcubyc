import Link from "next/link";
import { ChevronLeft, Download } from "lucide-react";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Downloads" };

const SETS: [string, string, string][] = [
  ["companies", "Companies", "Every company this season with stage, lead, quoted and agreed amounts"],
  ["contacts", "Contacts", "Every person, their company, phone, email and who holds them"],
  ["calls", "Calls and emails", "Every logged call, WhatsApp, email and meeting with its outcome"],
  ["reports", "Daily reports", "What each person reported, day by day"],
  ["attendance", "Attendance", "Who started work and at what time"],
];

export default async function DownloadsPage() {
  await requireRole("admin", "faculty");
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Downloads</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Excel opens in Excel or Google Sheets. Amounts stay as numbers, so totals add up.</p>
      </div>
      <ul className="divide-y divide-line overflow-hidden panel">
        {SETS.map(([id, title, sub]) => (
          <li key={id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium">{title}</span>
              <span className="block text-[12.5px] text-ink-3">{sub}</span>
            </span>
            <a href={`/api/export/${id}?format=xlsx`} className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong bg-raised px-3 text-[13px] font-medium hover:bg-line">
              <Download className="size-3.5" aria-hidden />Excel
            </a>
            <a href={`/api/export/${id}?format=csv`} className="press inline-flex h-9 items-center rounded-md border border-line-strong px-3 text-[13px] text-ink-2 hover:bg-raised">
              CSV
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
