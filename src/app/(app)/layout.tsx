import { requireProfile } from "@/lib/auth";
import { Nav } from "./Nav";
import { getSettings } from "@/lib/data";
import { daysBetween, todayIST } from "@/lib/domain/ist";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [me, fest] = await Promise.all([
    requireProfile(),
    getSettings().then((x) => x.fest_start).catch(() => "2027-02-04"),
  ]);
  const days = Math.max(0, daysBetween(todayIST(), fest));
  return (
    <div className="min-h-dvh pb-20 lg:pb-0 lg:pl-[244px]">
      <Nav role={me.role} name={me.full_name} daysToFest={days} />
      <main className="w-full max-w-[1480px] px-4 pt-5 pb-12 md:px-6 lg:px-10 lg:pt-8">{children}</main>
    </div>
  );
}
