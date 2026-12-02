import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const profile = await getSessionProfile();
  if (profile?.active) redirect("/");
  const removed = sp.removed === "1" || (profile && !profile.active);

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-[360px]">
        <div className="mb-8">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-gold uppercase">CUBYC Fest 2027</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sponsorship desk</h1>
          <p className="mt-1 text-sm text-ink-3">CHRIST (Deemed to be University), Yeshwanthpur Campus</p>
        </div>
        <LoginForm removed={!!removed} />
        <p className="mt-6 text-[13px] text-ink-3">
          Forgot your password? Ask your team lead to reset it.
        </p>
      </div>
    </main>
  );
}
