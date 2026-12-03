import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { TemplateEditor, type EditTpl } from "./TemplateEditor";

export const metadata = { title: "Templates" };

export default async function AdminTemplatesPage() {
  const me = await requireRole("admin");
  const db = await createClient();
  const [{ data }, settings] = await Promise.all([
    db.from("templates").select("id,name,kind,subject,body").neq("kind", "digest").order("position"),
    getSettings(),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Templates</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Emails and call scripts the team copies from. The preview fills in your own name and phone.</p>
      </div>
      <TemplateEditor templates={(data ?? []) as EditTpl[]} me={{ member_name: me.full_name, member_phone: me.phone, brochure_link: settings.brochure_link }} />
    </div>
  );
}
