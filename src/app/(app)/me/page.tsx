import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { Card } from "@/components/ui";
import { signOut } from "../../login/actions";

export const metadata = { title: "More" };

export default async function MePage() {
  const me = await requireProfile();
  const links: [string, string][] =
    me.role === "faculty"
      ? [["/dashboard", "Dashboard"], ["/companies", "Companies"], ["/attendance", "Attendance"], ["/suggest", "Suggest a lead"]]
      : [["/dashboard", "Dashboard"], ["/report", "Daily report"], ["/attendance", "Attendance"], ["/suggest", "Suggest a lead"], ["/templates", "Email templates and scripts"]];
  if (me.role === "admin") links.push(["/admin", "Admin"]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">{me.full_name}</h1>
        <p className="text-sm text-ink-3">{me.email} · {me.role}</p>
      </div>
      <Card>
        <ul>
          {links.map(([href, label]) => (
            <li key={href} className="border-b border-line last:border-0">
              <Link href={href} className="hoverable flex h-12 items-center px-4 text-[15px]">{label}</Link>
            </li>
          ))}
        </ul>
      </Card>
      <form action={signOut}>
        <button className="h-11 w-full rounded-md border border-line-strong bg-surface text-sm font-medium text-bad">Sign out</button>
      </form>
    </div>
  );
}
