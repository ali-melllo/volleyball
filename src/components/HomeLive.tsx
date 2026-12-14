"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeletons";
import { BRAND } from "@/config/brand";
import Avatar from "@/components/Avatar";
import { FORMATS } from "@/lib/formats";
import { useStore, type Day } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function HomeLive() {
  const { s, me, vote } = useStore();
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!s) return (
    <div className="mt-6 space-y-3" role="status" aria-label="Loading">
      <div className="flex gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-14 bg-white/20" />)}</div>
      <Skeleton className="h-4 w-64 max-w-full bg-white/20" /><Skeleton className="h-11 w-40 rounded-full bg-white/20" /><Skeleton className="mt-6 h-36 rounded-2xl md:max-w-md" />
    </div>
  );
  const at = (d: string) => new Date(`${d}T${BRAND.gameTime}:00`).getTime();
  const count = (d: Day) => Object.values(d.votes).filter((v) => v === "available").length;
  const upcoming = s.days.filter((d) => at(d.date) > (now || Date.now())); // skip game times that already passed
  const best = [...upcoming].sort((a, b) => Number(b.confirmed) - Number(a.confirmed) || count(b) - count(a))[0];
  const diff = best && now ? Math.max(0, at(best.date) - now) : 0;
  const parts = [["D", Math.floor(diff / 864e5)], ["H", Math.floor(diff / 36e5) % 24], ["M", Math.floor(diff / 6e4) % 60], ["S", Math.floor(diff / 1e3) % 60]] as const;
  const top = [...s.players].sort((a, b) => b.wins - a.wins).slice(0, 3);
  const joined = best?.votes[me] === "available";
  return (
    <>
      {best ? (
        <>
          <div className="mt-6 flex items-center gap-4" aria-label="Countdown to next game">
            {parts.map(([u, v]) => <div className="flex gap-px items-center" key={u}><div className="text-2xl flex font-bold tabular-nums md:text-5xl">{now ? String(v).padStart(2, "0") : "--"}</div><div className="text-xl md:text-3xl font-bold text-gray-500">{u}</div></div>)}
          </div>
          <p className="mt-3 text-xs text-nowrap text-white/80">{count(best)} of {s.players.length} players in for {best.date} at {BRAND.gameTime}{best.confirmed && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-black">{FORMATS[best.format].label}</span>}</p>
        </>
      ) : <p className="mt-6 text-sm text-white/80">No upcoming game yet. Open the schedule to plan one.</p>}
      <div className="mt-5 flex gap-3">
        {best && <button onClick={() => vote(best.date, "available")} disabled={joined} className={cn(joined && "opacity-30!" ,"rounded-full bg-gold w-6/12  py-3 text-nowrap text-sm font-semibold text-black text-center transition active:scale-95 disabled:opacity-60")}>{joined ? "Joined Next Game" : "Join next game"}</button>}
        <Link href="/schedule" className="rounded-full text-nowrap border border-white/40 px-6 py-3 text-sm font-medium text-white">View schedule</Link>
      </div>
      <section className="text-xs! mt-8 bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl rounded-2xl border border-line p-3 text-ink md:max-w-md">
        <h2 className="mb-3 font-semibold">Top three by wins</h2>
        {top.length === 0 ? <p className="text-sm text-mute">No players yet.</p> : (
          <ol className="space-y-2">
            {top.map((p, i) => <li key={p.id} className="flex items-center gap-3">
              {/* <span className="w-5 font-bold text-brand">{i + 1}</span> */}
              <Avatar p={p} /><span className="flex-1 text-xs font-medium">
                {p.name}{p.nick && <span className="text-mute"> “{p.nick}”</span>}</span>
              <span className="text-xs">{p.wins} wins</span>
            </li>
            )}
          </ol>
        )}
      </section>
    </>
  );
}
