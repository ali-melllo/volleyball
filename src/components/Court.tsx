"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { Box, Dices, Eraser, Square } from "lucide-react";
import Avatar from "@/components/Avatar";
import BallMark from "@/components/BallMark";
import { CourtSkeleton } from "@/components/Skeletons";
import { FORMATS, FORMAT_IDS, type Side } from "@/lib/formats";
import { useStore, type Player } from "@/lib/store";

const TEAM = { A: "#f5b800", B: "#1f5fd1" } as const;
const TILT = 40; // degrees the court leans back in 3D view
const at = (side: Side, x: number, y: number): [number, number] => (side === "A" ? [x, y] : [360 - x, 520 - y]);

// One spot on the floor. The ring lies flat on the court; the player stands upright on it
// (counter-rotated against the court tilt) and drops in from above when placed.
function Slot({ x, y, side, short, label, p, active, mine, counter, onTap }: {
  x: number; y: number; side: Side; short: string; label: string; p?: Player; active: boolean; mine: boolean; counter: MotionValue<number>; onTap: () => void;
}) {
  const col = TEAM[side];
  return (
    <button onClick={onTap} aria-label={`Team ${side}, ${label}, ${p ? p.name : "empty"}`} className="absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-brand" style={{ left: `${x / 3.6}%`, top: `${y / 5.2}%` }}>
      <motion.span className="absolute inset-0 rounded-full border-2" animate={active ? { scale: [1, 1.22, 1] } : { scale: 1 }} transition={active ? { repeat: Infinity, duration: 0.9 } : { duration: 0.2 }}
        style={{ borderColor: mine ? "#ffd21f" : col, borderStyle: p ? "solid" : "dashed", background: `${col}${p ? "40" : "14"}`, boxShadow: p ? `0 0 20px ${col}99` : "none" }} />
      {!p && <span className="absolute inset-0 grid place-items-center text-xs font-semibold text-ink/70">{short}</span>}
      {p && (
        <motion.span key={p.id} className="absolute bottom-1/2 left-1/2 -ml-6 flex w-12 flex-col items-center" style={{ rotateX: counter, transformOrigin: "50% 100%" }}
          initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
          <span className={`flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold shadow-lg ring-2 ${mine ? "ring-gold" : "ring-white"}`} style={{ background: col, color: side === "A" ? "#1a1a1a" : "#fff" }}>{p.number}</span>
          <span className="-mt-1 max-w-14 truncate rounded-full bg-surface/95 px-1.5 py-px text-[10px] font-semibold text-ink shadow">{p.name}</span>
        </motion.span>
      )}
    </button>
  );
}

// Ambient rally: a ball arcs back and forth over the net.
function Rally({ counter }: { counter: MotionValue<number> }) {
  return (
    <motion.div aria-hidden className="pointer-events-none ml-5 absolute left-1/2 [transform-style:preserve-3d]" style={{ x: "-50%" }} initial={{ top: "72%" }} animate={{ top: ["72%", "28%", "72%"] }} transition={{ duration: 5.2, repeat: Infinity, ease: "linear" }}>
      <span className="absolute left-1/2 top-0 h-2.5 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/30 blur-[2px]" />
      <motion.div className="absolute bottom-0 left-1/2 -ml-10" style={{ rotateX: counter, transformOrigin: "50% 100%" }}>
        <motion.div animate={{ y: [0, -66, 0, -66, 0], rotate: [0, 180, 360, 540, 720] }} transition={{ duration: 5.2, repeat: Infinity, times: [0, 0.25, 0.5, 0.75, 1], ease: "easeInOut" }}><BallMark size={28} /></motion.div>
      </motion.div>
    </motion.div>
  );
}

export default function Court() {
  const { s, me, place, setCourt } = useStore();
  const reduce = useReducedMotion();
  const tilt = useMotionValue(reduce ? 0 : TILT);
  const counter = useTransform(tilt, (v) => -v);
  const netScale = useTransform(tilt, [0, TILT], [0.08, 1]);
  const planeScale = useTransform(tilt, [0, TILT], [1, 1.06]);
  const [view3d, setView3d] = useState(!reduce);
  const [mode, setMode] = useState<"pick" | "team">("pick");
  const [target, setTarget] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), 2600); };
  const toggleView = () => { const next = !view3d; setView3d(next); void animate(tilt, next ? TILT : 0, { type: "spring", stiffness: 110, damping: 18 }); };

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
  const hint = mode === "pick" ? "Tap a free spot to take it · tap yours to leave" : "Tap any spot to assign a player";

  const tap = (key: string) => {
    const occ = s.court[key];
    if (mode === "team") { setTarget(key); return; }
    if (occ && occ !== me) { say(`${byId[occ]?.name} already plays ${labelOf(key)}.`); return; }
    if (occ === me) { void place(key, null); say("You left the court."); return; }
    void place(key, me); say(`You are now ${labelOf(key)} for Team ${key[0]}.`);
  };
  const generate = () => {
    const ids = s.players.map((p) => p.id).sort(() => Math.random() - 0.5).slice(0, F.n * 2);
    const map: Record<string, string> = {};
    ids.forEach((id, i) => { map[`${i % 2 ? "B" : "A"}${F.pos[Math.floor(i / 2)].id}`] = id; });
    void setCourt(map); say("Teams generated. Roll again or tap a spot to adjust.");
  };
  const mesh = "color-mix(in srgb, var(--ink) 45%, transparent)";

  return (
    // The whole screen fits the viewport. If it looks cramped or too short, tune the 13rem (header + bottom nav + paddings).
    <div className="mx-auto flex h-[calc(100dvh-13rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[30rem] max-w-md flex-col gap-2 md:h-[calc(100dvh-7rem)] md:max-w-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Game type, set when the game was confirmed">
          {FORMAT_IDS.map((f) => <button key={f} role="radio" aria-checked={g.format === f} disabled className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed ${g.format === f ? "bg-ink text-bg" : "border border-line text-mute opacity-40"}`}>{f}</button>)}
        </div>
        <span className="text-xs text-mute">{new Date(g.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
        <button onClick={toggleView} aria-pressed={view3d} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold">{view3d ? <Box size={14} /> : <Square size={14} />}{view3d ? "3D" : "Top"}</button>
      </div>

      <div className="relative min-h-0 flex-1 @container-size">
        <div className="absolute inset-0 grid place-items-center perspective-[1000px]">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="transform-3d" style={{ width: "min(94cqw, calc(94cqh * 0.6923))", aspectRatio: "360 / 520" }}>
            <motion.div className="relative h-full w-full rounded-[18px] transform-3d" style={{ rotateX: tilt, scale: planeScale, boxShadow: "0 10px 0 rgba(0,0,0,.35), 0 28px 44px rgba(0,0,0,.4)" }}>
              <div className="absolute inset-0 overflow-hidden rounded-[18px]" style={{ background: "var(--free)" }}>
                <svg viewBox="0 0 360 520" className="absolute inset-0 h-full w-full" aria-hidden>
                  <rect x="24" y="40" width="312" height="440" rx="6" style={{ fill: "var(--court)" }} />
                  <rect x="24" y="40" width="312" height="220" fill={TEAM.B} opacity=".12" />
                  <rect x="24" y="260" width="312" height="220" fill={TEAM.A} opacity=".12" />
                  <g fill="none" strokeLinecap="round" style={{ stroke: "var(--courtline)" }}>
                    <rect x="24" y="40" width="312" height="440" rx="6" strokeWidth="2.5" />
                    <line x1="24" x2="336" y1="187" y2="187" strokeWidth="1.5" opacity=".7" /><line x1="24" x2="336" y1="333" y2="333" strokeWidth="1.5" opacity=".7" />
                    <line x1="24" x2="336" y1="260" y2="260" strokeWidth="2" />
                  </g>
                  <text x="180" y="26" textAnchor="middle" fontSize="12" fontWeight="600" fill={TEAM.B}>TEAM B · {count("B")}/{F.n}</text>
                  <text x="180" y="508" textAnchor="middle" fontSize="12" fontWeight="600" fill={TEAM.A}>TEAM A · {count("A")}/{F.n}</text>
                </svg>
                <div className="absolute inset-0 bg-linear-to-b from-black/30 via-transparent to-transparent" />
              </div>
              {/* the net stands up from the center line and flattens in top view */}
              <motion.div aria-hidden className="pointer-events-none absolute inset-x-[2%] bottom-1/2 h-10" style={{ rotateX: counter, scaleY: netScale, transformOrigin: "50% 100%",
                background: `linear-gradient(var(--ink),var(--ink)) top/100% 4px no-repeat, repeating-linear-gradient(90deg,${mesh} 0 1px,transparent 1px 7px), repeating-linear-gradient(0deg,${mesh} 0 1px,transparent 1px 7px), rgba(0,0,0,.12)` }}>
                <span className="absolute -left-0.5 bottom-0 h-12 w-1 rounded bg-ink" /><span className="absolute -right-0.5 bottom-0 h-12 w-1 rounded bg-ink" />
              </motion.div>
              {(["A", "B"] as Side[]).flatMap((side) => F.pos.map((pos) => {
                const key = `${side}${pos.id}`; const [x, y] = at(side, pos.x, pos.y); const pid = s.court[key];
                return <Slot key={key} x={x} y={y} side={side} short={pos.short} label={pos.label} p={pid ? byId[pid] : undefined} active={target === key} mine={pid === me} counter={counter} onTap={() => tap(key)} />;
              }))}
              {!reduce && <Rally counter={counter} />}
            </motion.div>
          </motion.div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.div key={msg ?? mode} role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="rounded-full bg-surface/85 px-3 py-1.5 text-xs text-ink shadow backdrop-blur">{msg ?? hint}</motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <div className="relative grid grid-cols-2 rounded-2xl border border-line bg-surface p-1">
          {([["pick", "Pick position"], ["team", "Team formation"]] as const).map(([m, l]) => (
            <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`relative rounded-xl py-2 text-xs font-medium transition-colors ${mode === m ? "text-white" : "text-mute"}`}>
              {mode === m && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-xl bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}<span className="relative">{l}</span>
            </button>
          ))}
        </div>
        <button onClick={generate} disabled={s.players.length === 0} aria-label="Random teams" className="grid w-12 place-items-center rounded-2xl bg-brand text-white active:scale-95 disabled:opacity-50"><Dices size={20} /></button>
        <button onClick={() => { void setCourt({}); say("Court cleared."); }} aria-label="Clear court" className="grid w-12 place-items-center rounded-2xl border border-line bg-surface active:scale-95"><Eraser size={18} /></button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1" aria-label="Bench">
        <span className="shrink-0 text-xs font-semibold text-mute">Bench {bench.length}</span>
        {bench.map((p) => <span key={p.id} className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pl-0.5 pr-2.5 text-xs"><Avatar p={p} size={22} />{p.name}</span>)}
        {s.players.length === 0 ? <span className="text-xs text-mute">No players yet.</span> : bench.length === 0 && <span className="text-xs text-mute">Everyone is on the court.</span>}
      </div>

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