"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Crown, Flame, Gamepad2, Percent, Star, Trophy } from "lucide-react";
import { HeadingSkeleton, PodiumSkeleton } from "@/components/Skeletons";
import { type Player, useStore } from "@/lib/store";
import Avatar from "@/components/Avatar";

const CARD =
  "border border-line bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl";

const CATS: { id: string; label: string; val: (p: Player) => number; fmt: (n: number) => string; Icon: typeof Trophy }[] = [
  { id: "wins", label: "Most wins", val: (p) => p.wins, fmt: (n) => `${n}`, Icon: Trophy },
  { id: "games", label: "Games", val: (p) => p.games, fmt: (n) => `${n}`, Icon: Gamepad2 },
  { id: "rate", label: "Win rate", val: (p) => p.wins / Math.max(1, p.wins + p.losses), fmt: (n) => `${Math.round(n * 100)}%`, Icon: Percent },
  { id: "mvp", label: "MVP", val: (p) => p.mvps, fmt: (n) => `${n}`, Icon: Star },
  { id: "streak", label: "Streak", val: (p) => p.streak, fmt: (n) => `${n}`, Icon: Flame },
];

const ORDER = [2, 1, 3] as const;

const PODIUM: Record<1 | 2 | 3, { h: string; chip: string; ring: string; val: string }> = {
  1: { h: "min-h-[210px]", chip: "bg-gold text-black", ring: "ring-gold/50", val: "text-gold" },
  2: { h: "min-h-[175px]", chip: "bg-ink/10 text-ink", ring: "ring-line", val: "text-brand" },
  3: { h: "min-h-[160px]", chip: "bg-ink/10 text-ink", ring: "ring-line", val: "text-brand" },
};

export default function Leaderboard() {
  const { s, me } = useStore();
  const [cat, setCat] = useState(CATS[0]);

  if (!s)
    return (
      <div className="mx-auto max-w-2xl">
        <HeadingSkeleton />
        <div className="mt-4"><PodiumSkeleton /></div>
      </div>
    );

  const rank = [...s.players].sort((a, b) => cat.val(b) - cat.val(a));
  if (rank.length === 0)
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <p className="mt-2 text-sm text-mute">No players yet. Rankings appear as soon as someone joins.</p>
      </div>
    );

  const top = rank.slice(0, 3);
  const rest = rank.slice(3);
  const maxVal = Math.max(...rank.map((p) => cat.val(p)), 1);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <span className="text-xs text-mute">Ranked by {cat.label.toLowerCase()}</span>
      </div>

      <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATS.map((c) => {
          const on = cat.id === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setCat(c)}
              aria-pressed={on}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition active:scale-95 ${
                on ? "bg-brand text-white shadow-lg shadow-brand/25" : "border border-line text-mute hover:text-ink"
              }`}
            >
              <c.Icon size={15} />
              {c.label}
            </button>
          );
        })}
      </div>

      <motion.div key={cat.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <div className="mb-5 grid grid-cols-3 items-end gap-2">
          {ORDER.map((place) => {
            const p = top[place - 1];
            if (!p) return <div key={`spacer-${place}`} />;
            const st = PODIUM[place];
            return (
              <div
                key={p.id}
                className={`relative flex flex-col items-center justify-end rounded-2xl p-3 text-center ${CARD} ${st.h}`}
              >
                {place === 1 && <Crown size={20} className="mb-1 text-gold" />}
                <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${st.chip}`}>
                  {place}
                </div>
                <div className={`rounded-full ring-4 ${st.ring}`}>
                  <Avatar p={p} size={place === 1 ? 56 : 46} />
                </div>
                <div className="mt-2 w-full truncate text-sm font-bold">{p.name}</div>
                <div className="w-full truncate text-[11px] text-mute">{p.wins}W · {p.losses}L</div>
                <div className={`mt-1 text-2xl font-extrabold ${st.val}`}>{cat.fmt(cat.val(p))}</div>
              </div>
            );
          })}
        </div>

        {rest.length > 0 && (
          <ol className="space-y-2">
            {rest.map((p, i) => {
              const place = i + 4;
              const val = cat.val(p);
              const pct = Math.max(4, Math.round((val / maxVal) * 100));
              const isMe = p.id === me;
              return (
                <li key={p.id} className={`rounded-xl p-3 ${CARD} ${isMe ? "ring-2 ring-brand" : ""}`}>
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center text-sm font-bold text-mute">{place}</span>
                    <Avatar p={p} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 truncate text-sm font-semibold">
                        {p.name}
                        {isMe && (
                          <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">You</span>
                        )}
                      </div>
                      <div className="truncate text-xs text-mute">#{p.number} · {p.role}</div>
                    </div>
                    <span className="text-base font-bold">{cat.fmt(val)}</span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-brand/10">
                    <div className="h-full rounded-full bg-brand/70" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </motion.div>
    </div>
  );
}