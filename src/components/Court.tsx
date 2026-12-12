"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Dices, Eraser } from "lucide-react";
import Avatar from "@/components/Avatar";
import { CourtSkeleton } from "@/components/Skeletons";
import { FORMATS, FORMAT_IDS, type Side } from "@/lib/formats";
import { useStore } from "@/lib/store";

const TEAM = { A: "#f5b800", B: "#1f5fd1" } as const;
const at = (side: Side, x: number, y: number): [number, number] => (side === "A" ? [x, y] : [360 - x, 520 - y]);

export default function Court() {
  const { s, me, place, setCourt } = useStore();
  const [mode, setMode] = useState<"pick" | "team">("pick");
  const [target, setTarget] = useState<string | null>(null);
  const [msg, setMsg] = useState("Tap a free spot to take it. Tap your own spot to leave.");
  if (!s) return <CourtSkeleton />;

  const g = s.game;
  if (!g) return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-center">
      <p className="font-semibold">No confirmed game yet</p>
      <p className="mt-1 text-sm text-mute">Confirm a game on the schedule and choose its type (3v3, 4v4 or 6v6). The court opens here afterwards.</p>
      <Link href="/schedule" className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">Open schedule</Link>
    </div>
  );
  const F = FORMATS[g.format];
  const byId = Object.fromEntries(s.players.map((p) => [p.id, p]));
  const placed = new Set(Object.values(s.court));
  const bench = s.players.filter((p) => !placed.has(p.id));
  const count = (side: Side) => Object.keys(s.court).filter((k) => k[0] === side).length;
  const labelOf = (key: string) => F.pos.find((p) => p.id === Number(key.slice(1)))?.label ?? key;

  const tap = (key: string) => {
    const occ = s.court[key];
    if (mode === "team") { setTarget(key); return; }
    if (occ && occ !== me) { setMsg(`${byId[occ]?.name} already plays ${labelOf(key)}.`); return; }
    if (occ === me) { void place(key, null); setMsg("You left the court."); return; }
    void place(key, me); setMsg(`You are now ${labelOf(key)} for Team ${key[0]}.`);
  };
  const generate = () => {
    const ids = s.players.map((p) => p.id).sort(() => Math.random() - 0.5).slice(0, F.n * 2);
    const map: Record<string, string> = {};
    ids.forEach((id, i) => { map[`${i % 2 ? "B" : "A"}${F.pos[Math.floor(i / 2)].id}`] = id; });
    void setCourt(map); setMsg("Teams generated. Roll again or tap a spot to adjust.");
  };

  return (
    <div className="mx-auto max-w-md -mt-2">
      
      <svg data-reveal viewBox="0 0 360 520" className="w-full touch-manipulation drop-shadow-sm" role="group" aria-label={`Volleyball court, ${F.label}, net in the middle`}>
        <rect width="360" height="520" rx="22" style={{ fill: "var(--free)" }} />
        <rect x="24" y="40" width="312" height="440" rx="6" style={{ fill: "var(--court)" }} />
        <rect x="24" y="40" width="312" height="220" fill={TEAM.B} opacity=".1" />
        <rect x="24" y="260" width="312" height="220" fill={TEAM.A} opacity=".1" />
        <g fill="none" strokeLinecap="round" style={{ stroke: "var(--courtline)" }}>
          <rect x="24" y="40" width="312" height="440" rx="6" strokeWidth="2.5" />
          <line x1="24" x2="336" y1="187" y2="187" strokeWidth="1.5" opacity=".7" />
          <line x1="24" x2="336" y1="333" y2="333" strokeWidth="1.5" opacity=".7" />
        </g>
        <rect x="10" y="257" width="340" height="6" rx="3" style={{ fill: "var(--ink)" }} opacity=".85" />
        <circle cx="10" cy="260" r="5" style={{ fill: "var(--ink)" }} /><circle cx="350" cy="260" r="5" style={{ fill: "var(--ink)" }} />
        <text x="180" y="26" textAnchor="middle" fontSize="11" fontWeight="600" fill={TEAM.B}>TEAM B · {count("B")}/{F.n}</text>
        <text x="180" y="508" textAnchor="middle" fontSize="11" fontWeight="600" fill={TEAM.A}>TEAM A · {count("A")}/{F.n}</text>
        {(["A", "B"] as Side[]).flatMap((side) => F.pos.map((pos) => {
          const key = `${side}${pos.id}`; const [x, y] = at(side, pos.x, pos.y); const p = s.court[key] ? byId[s.court[key]] : undefined;
          return (
            <g key={key} role="button" tabIndex={0} aria-label={`Team ${side}, ${pos.label}, ${p ? p.name : "empty"}`} className="cursor-pointer transition-transform [transform-box:fill-box] [transform-origin:center] hover:scale-105" onClick={() => tap(key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(key); } }}>
              <circle cx={x} cy={y} r="27" fill={TEAM[side]} fillOpacity={p ? 1 : 0.08} stroke={p ? "#fff" : TEAM[side]} strokeWidth={p ? 2.5 : 1.8} strokeDasharray={p ? undefined : "4 4"} />
              {p ? (
                <motion.g key={p.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 22 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                  <text x={x} y={y + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill={side === "A" ? "#1a1a1a" : "#fff"}>{p.number}</text>
                  <text x={x} y={y + 44} textAnchor="middle" fontSize="11" fontWeight="600" style={{ fill: "var(--ink)", stroke: "var(--court)", strokeWidth: 3, paintOrder: "stroke" }}>{p.name}</text>
                </motion.g>
              ) : <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="600" style={{ fill: "var(--ink)" }} opacity=".7">{pos.short}</text>}
            </g>
          );
        }))}
      </svg>
      <div className="my-3">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Game type, set when the game was confirmed">
          {FORMAT_IDS.map((f) => <button key={f} role="radio" aria-checked={g.format === f} disabled className={`rounded-xl py-2 text-sm font-semibold disabled:cursor-not-allowed ${g.format === f ? "bg-ink text-bg" : "border border-line text-mute opacity-40"}`}>{FORMATS[f].label}</button>)}
        </div>
        <p className="mt-1.5 text-xs text-mute">{new Date(g.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} · game type is fixed when the game is confirmed.</p>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1">
        {([["pick", "Pick your position"], ["team", "Team formation"]] as const).map(([m, l]) => <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-xl py-2 text-sm font-medium ${mode === m ? "bg-brand text-white" : "text-mute"}`}>{l}</button>)}
      </div>
      <p className="mt-2 min-h-5 text-sm text-mute" role="status">{msg}</p>
      <div className="mt-3 flex gap-2">
        <button onClick={generate} disabled={s.players.length === 0} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white active:scale-95 disabled:opacity-50"><Dices size={18} />Random teams</button>
        <button onClick={() => { void setCourt({}); setMsg("Court cleared."); }} className="flex items-center gap-2 rounded-xl border border-line px-4 text-sm"><Eraser size={18} />Clear</button>
      </div>
      <h2 className="mb-2 mt-5 font-semibold">Bench ({bench.length})</h2>
      <div className="flex flex-wrap gap-2">{bench.map((p) => <span key={p.id} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm"><Avatar p={p} size={26} />{p.name}</span>)}{s.players.length === 0 ? <span className="text-sm text-mute">No players yet.</span> : bench.length === 0 && <span className="text-sm text-mute">Everyone is on the court.</span>}</div>
      <AnimatePresence>
        {target && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setTarget(null)}>
            <motion.div role="dialog" aria-modal="true" aria-label="Choose a player" className="max-h-[75dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-4 md:rounded-3xl" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}>
              <h3 className="mb-3 font-semibold">Team {target[0]} · {labelOf(target)}</h3>
              <ul className="space-y-1">
                {s.players.map((p) => <li key={p.id} data-noreveal><button onClick={() => { void place(target, p.id); setTarget(null); }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-bg"><Avatar p={p} /><span className="flex-1 text-sm font-medium">{p.name} <span className="text-mute">· {p.role}</span></span>{placed.has(p.id) && <span className="text-xs text-mute">on court, will move</span>}</button></li>)}
                {s.court[target] && <li data-noreveal><button onClick={() => { void place(target, null); setTarget(null); }} className="w-full rounded-xl border border-line p-2 text-sm">Free this spot</button></li>}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
