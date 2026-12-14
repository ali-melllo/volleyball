"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { Box, Dices, Eraser, Square } from "lucide-react";
import Avatar from "@/components/Avatar";
import BallMark from "@/components/BallMark";
import { CourtSkeleton } from "@/components/Skeletons";
import { FORMATS, FORMAT_IDS, type Side } from "@/lib/formats";
import { useStore, type Player } from "@/lib/store";

const TEAM = { A: "#f5b800", B: "#1f5fd1" } as const;
const TILT = 40; // degrees the court leans back in 3D view
const LIFT = { duration: 1.1, ease: [0.22, 1, 0.36, 1] } as const; // one easing for the intro and the 3D/Top toggle

// Extra breathing room: push the front rows away from the net and spread the columns a little.
const spread = (x: number, y: number): [number, number] => {
  const dy = y - 260;
  return [180 + (x - 180) * 1.08, 260 + (dy < 100 ? dy * 1.45 : dy * 1.12)];
};
const at = (side: Side, x: number, y: number): [number, number] => {
  const [sx, sy] = spread(x, y);
  return side === "A" ? [sx, sy] : [360 - sx, 520 - sy];
};

// A small standing player: head, jersey with number, arms and legs, lightly shaded so it reads as 3D.
function Figure({ col, num, fg }: { col: string; num: number; fg: string }) {
  return (
    <svg width="26" height="38" viewBox="0 0 26 38" aria-hidden>
      <rect x="7" y="27" width="4.5" height="10" rx="2" fill="#23232b" /><rect x="14.5" y="27" width="4.5" height="10" rx="2" fill="#23232b" />
      <rect x="2.5" y="14" width="4.5" height="12" rx="2.2" fill="#e8b88f" transform="rotate(8 4.7 14)" /><rect x="19" y="14" width="4.5" height="12" rx="2.2" fill="#e8b88f" transform="rotate(-8 21.2 14)" />
      <rect x="5.5" y="13" width="15" height="17" rx="4" fill={col} />
      <rect x="5.5" y="13" width="6" height="17" rx="3" fill="#fff" opacity=".2" /><rect x="14.5" y="13" width="6" height="17" rx="3" fill="#000" opacity=".14" />
      <text x="13" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fill={fg}>{num}</text>
      <circle cx="13" cy="7.5" r="6" fill="#f0c7a0" /><path d="M7 7.5a6 6 0 0 1 12 0c-3-2.5-9-2.5-12 0z" fill="#2b2b33" />
    </svg>
  );
}

// One spot on the floor. It is purely visual: the ring lies flat on the court (filled with the team color once someone
// is placed) and the player stands upright on it (counter-rotated against the tilt). Taps are handled by a flat overlay.
type Reg = (key: string, part: "ring" | "fig", el: HTMLElement | null) => void;
function Slot({ id, x, y, short, side, p, active, mine, counter, delay, reg, onMove }: {
  id: string; x: number; y: number; short: string; side: Side; p?: Player; active: boolean; mine: boolean; counter: MotionValue<number>; delay: number; reg: Reg; onMove: () => void;
}) {
  const col = TEAM[side];
  const fg = side === "A" ? "#1a1a1a" : "#fff";
  return (
    <div aria-hidden className="pointer-events-none absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 transform-3d" style={{ left: `${x / 3.6}%`, top: `${y / 5.2}%` }}>
      <motion.span ref={(el) => reg(id, "ring", el)} className="absolute inset-0 rounded-full border-2" animate={active ? { scale: [1, 1.22, 1] } : { scale: 1 }} transition={active ? { repeat: Infinity, duration: 0.9 } : { duration: 0.2 }}
        style={{ borderColor: p ? "rgba(255,255,255,.85)" : col, borderStyle: p ? "solid" : "dashed", background: p ? col : `${col}14`, boxShadow: p ? `0 0 16px ${col}aa, inset 0 -4px 8px rgba(0,0,0,.25)` : "none" }} />
      {!p && <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-ink/70">{short}</span>}
      {p && (
        <motion.span ref={(el) => reg(id, "fig", el)} key={p.id} className="absolute bottom-1/2 left-1/2 -ml-5 flex w-10 flex-col items-center" style={{ rotateX: counter, transformOrigin: "50% 100%" }}
          initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay }} onUpdate={onMove} onAnimationComplete={onMove}>
          <Figure col={col} num={p.number} fg={fg} />
          <span className="-mt-1 max-w-14 truncate rounded-full bg-surface/95 px-1.5 py-px text-[9px] font-semibold text-ink shadow">{mine ? "You" : p.name}</span>
        </motion.span>
      )}
    </div>
  );
}

// Ambient rally: a ball arcs back and forth over the net. Only transforms are animated (no layout work per frame).
function Rally({ counter }: { counter: MotionValue<number> }) {
  return (
    <motion.div aria-hidden className="pointer-events-none absolute ml-5 inset-y-0 left-1/2 w-0 transform-3d" initial={{ y: "22%" }} animate={{ y: ["22%", "-22%", "22%"] }} transition={{ duration: 5.2, repeat: Infinity, ease: "linear" }}>
      <span className="absolute left-0 top-1/2 h-2.5 w-8 -translate-x-full -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(0,0,0,.4), transparent)" }} />
      <motion.div className="absolute bottom-1/2 left-0 -ml-10" style={{ rotateX: counter, transformOrigin: "50% 100%" }}>
        <motion.div className="scale-90" animate={{ y: [0, -66, 0, -66, 0], rotate: [0, 180, 360, 540, 720] }} transition={{ duration: 5.2, repeat: Infinity, times: [0, 0.25, 0.5, 0.75, 1], ease: "easeInOut" }}><BallMark size={28} /></motion.div>
      </motion.div>
    </motion.div>
  );
}

export default function Court() {
  const { s, me, place, setCourt } = useStore();
  const reduce = useReducedMotion();
  const tilt = useMotionValue(0);
  const counter = useTransform(tilt, (v) => -v);
  const netScale = useTransform(tilt, [0, TILT], [0.08, 1]);
  const planeScale = useTransform(tilt, [0, TILT], [1, 1.06]);
  const [view3d, setView3d] = useState(true);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"pick" | "team">("pick");
  const [target, setTarget] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), 2600); };

  // Intro: the court starts flat and lifts into 3D. It only starts once the court is really on screen
  // (not while the skeleton is showing), which is what made the old intro look like a jump.
  const live = Boolean(s?.game);
  useEffect(() => {
    if (!live) return;
    if (reduce) { tilt.set(0); setView3d(false); setReady(true); return; }
    tilt.set(0); setView3d(true); setReady(false);
    const c = animate(tilt, TILT, { ...LIFT, delay: 0.25 });
    const t = setTimeout(() => setReady(true), 1700);
    return () => { c.stop(); clearTimeout(t); };
  }, [live, reduce, tilt]);
  const toggleView = () => { const next = !view3d; setView3d(next); void animate(tilt, next ? TILT : 0, { ...LIFT, duration: 0.8 }); };

  // Taps do not rely on 3D hit-testing (flaky in some browsers). Instead, flat transparent buttons are laid over each
  // spot using the real on-screen (projected) position of its ring and player, re-measured whenever things move.
  const slotEls = useRef<Record<string, { ring?: HTMLElement; fig?: HTMLElement }>>({});
  const hitRing = useRef<Record<string, HTMLButtonElement | null>>({});
  const hitBody = useRef<Record<string, HTMLButtonElement | null>>({});
  const layerRef = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const reg = useCallback<Reg>((key, part, el) => { const e = (slotEls.current[key] ??= {}); if (el) e[part] = el; else delete e[part]; }, []);
  const layout = useCallback(() => {
    const host = layerRef.current; if (!host) return;
    const h = host.getBoundingClientRect();
    const box = (el: HTMLElement, l: number, tp: number, r: number, b: number, pad: number) => {
      const w = Math.max(r - l + pad * 2, 44), ht = Math.max(b - tp + pad * 2, 44);
      el.style.width = `${w}px`; el.style.height = `${ht}px`;
      el.style.left = `${(l + r) / 2 - h.left - w / 2}px`; el.style.top = `${(tp + b) / 2 - h.top - ht / 2}px`;
    };
    const ops: (() => void)[] = [];
    for (const [key, e] of Object.entries(slotEls.current)) { // read everything first, then write (no layout thrash)
      const rr = e.ring?.getBoundingClientRect(), fr = e.fig?.getBoundingClientRect();
      const rb = hitRing.current[key], bb = hitBody.current[key];
      if (rr && rb) ops.push(() => box(rb, rr.left, rr.top, rr.right, rr.bottom, 8));
      if (bb) ops.push(() => { if (rr && fr) { bb.style.display = "block"; box(bb, Math.min(rr.left, fr.left), Math.min(rr.top, fr.top), Math.max(rr.right, fr.right), Math.max(rr.bottom, fr.bottom), 4); } else bb.style.display = "none"; });
    }
    ops.forEach((f) => f());
  }, []);
  const schedule = useCallback(() => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(layout); }, [layout]);
  useMotionValueEvent(tilt, "change", schedule);
  useEffect(() => {
    const host = layerRef.current; if (!host) return;
    const ro = new ResizeObserver(schedule); ro.observe(host);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, [schedule, live]);
  const courtKey = s?.court;
  useEffect(() => { schedule(); }, [schedule, courtKey, live, ready, view3d]);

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
    <div className="mx-auto flex h-[calc(100dvh-13rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-120 max-w-md flex-col gap-2 md:h-[calc(100dvh-7rem)] md:max-w-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Game type, set when the game was confirmed">
          {FORMAT_IDS.map((f) => <button key={f} role="radio" aria-checked={g.format === f} disabled className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed ${g.format === f ? "bg-ink text-bg" : "border border-line text-mute opacity-40"}`}>{f}</button>)}
        </div>
        <span className="text-xs ml-2 text-mute">{new Date(g.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
        <button onClick={toggleView} aria-pressed={view3d} className="flex items-center w-15 gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold">{view3d ? <Box size={14} /> : <Square size={14} />}{view3d ? "3D" : "Top"}</button>
      </div>

      <div className="relative min-h-0 flex-1 @container-size">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="absolute inset-0 grid place-items-center perspective-[1000px]">
          <div className="transform-3d" style={{ width: "min(94cqw, calc(94cqh * 0.6923))", aspectRatio: "360 / 520" }}>
            <motion.div className="relative h-full w-full rounded-[18px] transform-3d" style={{ rotateX: tilt, scale: planeScale, willChange: "transform", boxShadow: "0 10px 0 rgba(0,0,0,.35), 0 28px 44px rgba(0,0,0,.4)" }}>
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
              {/* the net stands up from the center line and flattens in top view (never blocks taps) */}
              <motion.div aria-hidden className="pointer-events-none absolute inset-x-[2%] bottom-1/2 h-8" style={{ rotateX: counter, scaleY: netScale, transformOrigin: "50% 100%",
                background: `linear-gradient(var(--ink),var(--ink)) top/100% 4px no-repeat, repeating-linear-gradient(90deg,${mesh} 0 1px,transparent 1px 7px), repeating-linear-gradient(0deg,${mesh} 0 1px,transparent 1px 7px), rgba(0,0,0,.12)` }}>
                <span className="absolute -left-0.5 bottom-0 h-10 w-1 rounded bg-ink" /><span className="absolute -right-0.5 bottom-0 h-10 w-1 rounded bg-ink" />
              </motion.div>
              {(["A", "B"] as Side[]).flatMap((side, si) => F.pos.map((pos, pi) => {
                const key = `${side}${pos.id}`; const [x, y] = at(side, pos.x, pos.y); const pid = s.court[key];
                return <Slot key={key} id={key} x={x} y={y} side={side} short={pos.short} p={pid ? byId[pid] : undefined} active={target === key} mine={pid === me} counter={counter} delay={ready ? 0 : 1.45 + (si * F.pos.length + pi) * 0.05} reg={reg} onMove={schedule} />;
              }))}
              {!reduce && ready && <Rally counter={counter} />}
            </motion.div>
          </div>
        </motion.div>
        <div ref={layerRef} className="absolute inset-0">
          {(["A", "B"] as Side[]).flatMap((side) => F.pos.map((pos) => { const key = `${side}${pos.id}`; return <button key={`${key}-body`} ref={(el) => { hitBody.current[key] = el; }} onClick={() => tap(key)} aria-hidden tabIndex={-1} className="absolute left-0 top-0 hidden touch-manipulation" />; }))}
          {(["A", "B"] as Side[]).flatMap((side) => F.pos.map((pos) => { const key = `${side}${pos.id}`; const pid = s.court[key];
            return <button key={`${key}-ring`} ref={(el) => { hitRing.current[key] = el; }} onClick={() => tap(key)} aria-label={`Team ${side}, ${pos.label}, ${pid ? byId[pid]?.name : "empty"}`} className="absolute left-0 top-0 touch-manipulation rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand" />; }))}
        </div>
        {/* <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.div key={msg ?? mode} role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="rounded-full bg-surface/95 px-3 py-1 text-mute text-xs text-ink shadow">{msg ?? hint}</motion.div>
          </AnimatePresence>
        </div> */}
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