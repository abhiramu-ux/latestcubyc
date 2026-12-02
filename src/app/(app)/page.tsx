import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { todayIST, shortDay } from "@/lib/domain/ist";
import { createClient } from "@/lib/supabase/server";
import { StartWork } from "./StartWork";
import { FollowUps } from "./FollowUps";

export const metadata = { title: "Today" };

export default async function Home() {
  const me = await requireProfile();
  if (me.role === "faculty") redirect("/dashboard");
  const today = todayIST();
  const db = await createClient();
  const { data: att } = await db.from("attendance").select("started_at").eq("member_id", me.id).eq("day", today).maybeSingle();
  const first = me.full_name.split(" ")[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[30px] leading-tight font-extrabold">Hi {first}</h1>
          <p className="text-[13px] text-ink-3">{weekday(today)}, {shortDay(today)}</p>
        </div>
        <StartWork startedAt={att?.started_at ?? null} />
      </div>
      <FollowUps memberId={me.id} today={today} />
    </div>
  );
}

function weekday(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
}
