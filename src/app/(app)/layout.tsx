import { requireProfile } from "@/lib/auth";
import { Nav } from "./Nav";
import { getSettings } from "@/lib/data";
import { daysBetween, todayIST } from "@/lib/domain/ist";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const me = await requireProfile();
  const fest = await getSettings().then((x) => x.fest_start).catch(() => "2027-02-04");
  const days = Math.max(0, daysBetween(todayIST(), fest));
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <Nav role={me.role} name={me.full_name} daysToFest={days} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pt-5 pb-10 md:px-6 md:pt-8">{children}</main>
    </div>
  );
}
