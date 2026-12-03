import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { SettingsForm } from "./SettingsForm";

export const metadata = { title: "Targets and reminders" };

export default async function SettingsPage() {
  await requireRole("admin");
  const s = await getSettings();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Targets and reminders</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">The goal, the dates, and how soon follow-ups come back to the team.</p>
      </div>
      <SettingsForm s={s} />
    </div>
  );
}
