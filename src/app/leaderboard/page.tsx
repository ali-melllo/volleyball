"use client";
import { HeadingSkeleton, PodiumSkeleton } from "@/components/Skeletons";
import { useState } from "react";
import { type Player, useStore } from "@/lib/store";
import Avatar from "@/components/Avatar";

const CATS: { id: string; label: string; val: (p: Player) => number; fmt: (n: number) => string }[] = [
  { id: "wins", label: "Most wins", val: (p) => p.wins, fmt: (n) => `${n}` },
  { id: "games", label: "Games played", val: (p) => p.games, fmt: (n) => `${n}` },
  { id: "rate", label: "Win rate", val: (p) => p.wins / Math.max(1, p.wins + p.losses), fmt: (n) => `${Math.round(n * 100)}%` },
  { id: "mvp", label: "MVP awards", val: (p) => p.mvps, fmt: (n) => `${n}` },
  { id: "streak", label: "Streak", val: (p) => p.streak, fmt: (n) => `${n}` },
];

export default function Leaderboard() {
  const { s } = useStore();
  const [cat, setCat] = useState(CATS[0]);
  if (!s) return <div className="mx-auto max-w-2xl"><HeadingSkeleton /><div className="mt-4"><PodiumSkeleton /></div></div>;
  const rank = [...s.players].sort((a, b) => cat.val(b) - cat.val(a));
  const order = [1, 0, 2].filter((i) => rank[i]);
  if (rank.length === 0) return <div className="mx-auto max-w-2xl"><h1 className="text-2xl font-bold">Leaderboard</h1><p className="mt-2 text-sm text-mute">No players yet. Rankings appear as soon as someone joins.</p></div>;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-3 text-2xl font-bold">Leaderboard</h1>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {CATS.map((c) => <button key={c.id} onClick={() => setCat(c)} aria-pressed={cat.id === c.id} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${cat.id === c.id ? "bg-brand text-white" : "border border-line text-mute"}`}>{c.label}</button>)}
      </div>
      <div className="mb-5 grid grid-cols-3 items-end gap-2">
        {order.map((i) => { const p = rank[i]; return (
          <div key={p.id} className="flex flex-col items-center rounded-2xl border border-line bg-surface p-3 text-center" style={{ minHeight: i === 0 ? 190 : i === 1 ? 160 : 140, borderColor: i === 0 ? "#ffd21f" : undefined }}>
            <span className="mb-1 text-xl font-bold text-brand">{i + 1}</span><Avatar p={p} size={44} /><div className="mt-2 text-sm font-semibold">{p.name}</div><div className="text-lg font-bold">{cat.fmt(cat.val(p))}</div>
          </div>); })}
      </div>
      <ol className="space-y-2">
        {rank.slice(3).map((p, i) => <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"><span className="w-5 text-mute">{i + 4}</span><Avatar p={p} size={30} /><span className="flex-1 text-sm font-medium">{p.name}</span><span className="font-semibold">{cat.fmt(cat.val(p))}</span></li>)}
      </ol>
    </div>
  );
}
