import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { TemplateBrowser, type Tpl } from "./TemplateBrowser";

export const metadata = { title: "Templates" };

export default async function TemplatesPage() {
  const me = await requireRole("admin", "member");
  const db = await createClient();
  const [{ data }, settings] = await Promise.all([
    db.from("templates").select("id,name,kind,subject,body").neq("kind", "digest").order("position"),
    getSettings(),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Templates</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Fill in who it&apos;s for, then copy or open it in your email. Anything still in braces needs filling by hand.</p>
      </div>
      <TemplateBrowser
        templates={(data ?? []) as Tpl[]}
        vars={{ member_name: me.full_name, member_phone: me.phone, brochure_link: settings.brochure_link }}
      />
    </div>
  );
}
