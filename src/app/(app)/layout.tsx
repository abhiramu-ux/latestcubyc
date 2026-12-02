import { requireProfile } from "@/lib/auth";
import { Nav } from "./Nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const me = await requireProfile();
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <Nav role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pt-5 pb-10 md:px-6 md:pt-8">{children}</main>
    </div>
  );
}
