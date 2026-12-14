"use client";
import Avatar from "@/components/Avatar";
import { AnimatedList } from "@/components/ui/animated-list";
import { GridSkeleton, HeadingSkeleton } from "@/components/Skeletons";
import { useStore } from "@/lib/store";

export default function Players() {
  const { s } = useStore();
  if (!s)
    return (
      <div className="mx-auto max-w-4xl">
        <HeadingSkeleton />
        <div className="mt-4"><GridSkeleton count={6} /></div>
      </div>
    );
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }));
    a.download = "volleyball-crew.json";
    a.click();
  };
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">The crew</h1>
        <button onClick={download} className="rounded-full border border-line px-3 py-1.5 text-xs">Export backup</button>
      </div>
      {s.players.length === 0 && (
        <p className="text-sm text-mute">No players yet. New members appear here as they sign up.</p>
      )}
      <AnimatedList delay={500} className="grid gap-3 sm:grid-cols-2 items-stretch">
        {[...s.players].reverse().map((p) => (
          <div
            key={p.id}
            className="relative h-full overflow-hidden rounded-2xl border border-line bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl p-4 py-3"
          >
            <span className="absolute right-3 top-1 text-6xl font-bold opacity-10" style={{ color: p.color }}>{p.number}</span>
            <div className="flex items-center uppercase gap-3">
              <Avatar p={p} size={48} />
              <div>
                <div className="font-semibold">{p.name} <span className="font-normal text-mute">“{p.nick}”</span></div>
                <div className="text-xs text-mute">#{p.number} · {p.role}</div>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
              {([["Games", p.games], ["Wins", p.wins], ["MVP", p.mvps], ["Streak", p.streak]] as const).map(([k, v]) => (
                <div key={k}>
                  <dd className="text-lg font-bold">{v}</dd>
                  <dt className="text-mute">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </AnimatedList>
    </div>
  );
}