"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Box, Dices, Eraser, Eye, Square } from "lucide-react";
import Avatar from "@/components/Avatar";
import BallMark from "@/components/BallMark";
import { CourtSkeleton } from "@/components/Skeletons";
import { FORMATS, FORMAT_IDS, type Side } from "@/lib/formats";
import { useStore, type Player } from "@/lib/store";
import { cn } from "@/lib/utils";

const TEAM = { A: "#f5b800", B: "#1f5fd1" } as const;
const TILT = 46;
const FLAT = 0.001; // keep the element on the 3D render path in "2D" mode (visually flat)
const SY = 1.3;
const DUR = 1.1;
const TR = `transform ${DUR}s cubic-bezier(.22,1,.36,1)`;

type Cam = { deg: number; sy: number; tr: string };
const upright = (c: Cam, collapse = false): CSSProperties => ({
  transform: `rotateX(${-c.deg}deg) scaleY(${c.sy !== 1 ? 1 / c.sy : collapse ? 0.08 : 1})`,
  transformOrigin: "50% 100%",
  transition: c.tr,
});

const spread = (x: number, y: number): [number, number] => {
  const dy = y - 260;
  return [180 + (x - 180) * 1.08, 260 + (dy < 100 ? dy * 1.45 : dy * 1.12)];
};
const at = (side: Side, x: number, y: number): [number, number] => {
  const [sx, sy] = spread(x, y);
  return side === "A" ? [sx, sy] : [360 - sx, 520 - sy];
};

function Figure({ col, num, fg }: { col: string; num: number; fg: string }) {
  return (
    <svg width="26" height="38" viewBox="0 0 26 38" aria-hidden>
      <rect x="7" y="27" width="4.5" height="10" rx="2" fill="#23232b" />
      <rect x="14.5" y="27" width="4.5" height="10" rx="2" fill="#23232b" />
      <rect x="2.5" y="14" width="4.5" height="12" rx="2.2" fill="#e8b88f" transform="rotate(8 4.7 14)" />
      <rect x="19" y="14" width="4.5" height="12" rx="2.2" fill="#e8b88f" transform="rotate(-8 21.2 14)" />
      <rect x="5.5" y="13" width="15" height="17" rx="4" fill={col} />
      <rect x="5.5" y="13" width="6" height="17" rx="3" fill="#fff" opacity=".2" />
      <rect x="14.5" y="13" width="6" height="17" rx="3" fill="#000" opacity=".14" />
      <text x="13" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fill={fg}>{num}</text>
      <circle cx="13" cy="7.5" r="6" fill="#f0c7a0" />
      <path d="M7 7.5a6 6 0 0 1 12 0c-3-2.5-9-2.5-12 0z" fill="#2b2b33" />
    </svg>
  );
}

type Reg = (key: string, part: "ring" | "fig", el: HTMLElement | null) => void;
function Slot({ id, x, y, short, side, p, active, mine, cam, delay, reg, onMove }: {
  id: string; x: number; y: number; short: string; side: Side; p?: Player; active: boolean; mine: boolean; cam: Cam; delay: number; reg: Reg; onMove: () => void;
}) {
  const col = TEAM[side];
  const fg = side === "A" ? "#1a1a1a" : "#fff";

  useEffect(() => () => { reg(id, "ring", null); reg(id, "fig", null); }, [id, reg]);

  return (
    <div aria-hidden className="pointer-events-none absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 transform-3d" style={{ left: `${x / 3.6}%`, top: `${y / 5.2}%` }}>
      <motion.span
        ref={(el) => reg(id, "ring", el)}
        className="absolute inset-0 rounded-full border-2"
        animate={active ? { scale: [1, 1.22, 1] } : { scale: 1 }}
        transition={active ? { repeat: Infinity, duration: 0.9 } : { duration: 0.2 }}
        style={{
          borderColor: p ? "rgba(255,255,255,.9)" : col,
          borderStyle: p ? "solid" : "dashed",
          background: p ? col : `${col}26`,
          boxShadow: p ? `0 0 16px ${col}aa, inset 0 -4px 8px rgba(0,0,0,.25)` : `inset 0 0 0 1px ${col}55`,
        }}
      />
      {!p && <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-ink/80">{short}</span>}
      {p && <span className="absolute left-1/2 top-1/2 h-2.5 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(0,0,0,.5), transparent)" }} />}
      {p && (
        <div ref={(el) => reg(id, "fig", el)} className="absolute bottom-1/2 left-1/2 -ml-5 w-10" style={upright(cam)}>
          <motion.span key={p.id} className="flex flex-col items-center" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay }} onAnimationComplete={onMove}>
            <Figure col={col} num={p.number} fg={fg} />
            <span className="-mt-1 max-w-14 truncate rounded-full bg-surface/95 px-1.5 py-px text-[9px] font-semibold text-ink shadow">{mine ? "You" : p.name}</span>
          </motion.span>
        </div>
      )}
    </div>
  );
}

function Rally({ cam }: { cam: Cam }) {
  return (
    <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 ml-5 w-0 transform-3d" initial={{ y: "22%" }} animate={{ y: ["22%", "-22%", "22%"] }} transition={{ duration: 5.2, repeat: Infinity, ease: "linear" }}>
      <span className="absolute left-0 top-1/2 h-2.5 w-8 -translate-x-full -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(0,0,0,.4), transparent)" }} />
      <div className="absolute bottom-1/2 left-0 -ml-10" style={upright(cam)}>
        <motion.div className="scale-90" animate={{ y: [0, -66, 0, -66, 0], rotate: [0, 180, 360, 540, 720] }} transition={{ duration: 5.2, repeat: Infinity, times: [0, 0.25, 0.5, 0.75, 1], ease: "easeInOut" }}>
          <BallMark size={28} />
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function Court() {
  const { s, me, place, setCourt } = useStore();
  const reduce = Boolean(useReducedMotion());
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(true);
  const [mode, setMode] = useState<"pick" | "team">("pick");
  const [target, setTarget] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastTap = useRef<Record<string, number>>({});
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), 2600); };
  const cam: Cam = { deg: on ? TILT : FLAT, sy: on ? SY : 1, tr: reduce ? "none" : TR };
  const live = Boolean(s?.game);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [fitH, setFitH] = useState<number | null>(null);
  useEffect(() => {
    if (!live) return;
    const fit = () => {
      const el = wrapRef.current; if (!el) return;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const nav = document.querySelector<HTMLElement>('nav[aria-label="Main"]');
      const navH = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().height : 0;
      setFitH(Math.max(320, Math.floor(vh - el.getBoundingClientRect().top - (navH || 16) - 8)));
    };
    fit();
    const t = setTimeout(fit, 350);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      clearTimeout(t);
      document.documentElement.style.overflow = prev;
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [live]);

  const slotEls = useRef<Record<string, { ring?: HTMLElement; fig?: HTMLElement }>>({});
  const hit = useRef<Record<string, HTMLButtonElement | null>>({});
  const layerRef = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const reg = useCallback<Reg>((key, part, el) => {
    const e = (slotEls.current[key] ??= {});
    if (el) e[part] = el; else delete e[part];
  }, []);

  const layout = useCallback(() => {
    const host = layerRef.current; if (!host) return;
    const h = host.getBoundingClientRect();
    const box = (el: HTMLElement, l: number, tp: number, r: number, b: number, pad: number) => {
      const w = Math.max(r - l + pad * 2, 44), ht = Math.max(b - tp + pad * 2, 44);
      el.style.width = `${w}px`;
      el.style.height = `${ht}px`;
      el.style.left = `${(l + r) / 2 - h.left - w / 2}px`;
      el.style.top = `${(tp + b) / 2 - h.top - ht / 2}px`;
    };
    const ops: (() => void)[] = [];
    for (const [key, e] of Object.entries(slotEls.current)) {
      const rr = e.ring?.getBoundingClientRect();
      const fr = e.fig?.getBoundingClientRect();
      const btn = hit.current[key];
      if (!btn) continue;
      if (!rr) { ops.push(() => { btn.style.display = "none"; }); continue; }
      const l = Math.min(rr.left, fr?.left ?? rr.left);
      const tp = Math.min(rr.top, fr?.top ?? rr.top);
      const r = Math.max(rr.right, fr?.right ?? rr.right);
      const b = Math.max(rr.bottom, fr?.bottom ?? rr.bottom);
      ops.push(() => { btn.style.display = "block"; box(btn, l, tp, r, b, 10); });
    }
    ops.forEach((f) => f());
  }, []);

  const schedule = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(layout);
  }, [layout]);

  useEffect(() => {
    const host = layerRef.current; if (!host) return;
    const ro = new ResizeObserver(schedule);
    ro.observe(host);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, [schedule, live]);

  const courtKey = s?.court;
  useEffect(() => { schedule(); }, [schedule, courtKey, live, ready, on, busy, fitH]);

  useEffect(() => {
    if (!live) return;
    if (reduce) { setOn(false); setReady(true); return; }
    setOn(false);
    setReady(false);
    const a = setTimeout(() => setOn(true), 300);
    const b = setTimeout(() => setReady(true), 1700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [live, reduce]);

  useEffect(() => {
    if (!live) return;
    setBusy(true);
    const t = setTimeout(() => setBusy(false), reduce ? 50 : DUR * 1000 + 200);
    return () => clearTimeout(t);
  }, [on, live, reduce]);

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
  const count = (side: Side) => Object.keys(s.court).filter((k) => k[0] === side).length;
  const labelOf = (key: string) => F.pos.find((p) => p.id === Number(key.slice(1)))?.label ?? key;

  const tap = (key: string) => {
    if (busy) return;
    const now = Date.now();
    if (now - (lastTap.current[key] ?? 0) < 300) return;
    lastTap.current[key] = now;

    const occ = s.court[key];
    if (mode === "team") { setTarget(key); return; }
    if (occ && occ !== me) { 
      // say(`${byId[occ]?.name} already plays ${labelOf(key)}.`);
       return; }
    if (occ === me) { void place(key, null);
      //  say("You left the court.");
        return; }
    void place(key, me);
    // say(`You are now ${labelOf(key)} for Team ${key[0]}.`);
  };

  const generate = () => {
    const ids = s.players.map((p) => p.id).sort(() => Math.random() - 0.5).slice(0, F.n * 2);
    const map: Record<string, string> = {};
    ids.forEach((id, i) => { map[`${i % 2 ? "B" : "A"}${F.pos[Math.floor(i / 2)].id}`] = id; });
    void setCourt(map);
    say("Teams generated. Roll again or tap a spot to adjust.");
  };
  const mesh = "color-mix(in srgb, var(--ink) 45%, transparent)";

  const courtStyle: CSSProperties = { width: "min(96cqw, 58cqh)", aspectRatio: "360 / 520" };

  return (
    <div
      ref={wrapRef}
      style={fitH ? { height: fitH } : undefined}
      className={`mx-auto flex max-w-md flex-col gap-2 md:max-w-lg ${fitH ? "" : "h-[calc(100dvh-13rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))]"}`}
    >
      <div className="flex items-center z-20 justify-between gap-2">
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Game type, set when the game was confirmed">
          {FORMAT_IDS.map((f) => (
            <button key={f} role="radio" aria-checked={g.format === f} disabled className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed ${g.format === f ? "bg-ink text-bg" : "border border-line text-mute opacity-40"}`}>{f}</button>
          ))}
        </div>
        <span className="ml-2 text-xs text-mute">{new Date(g.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
        <button onClick={() => setOn(!on)} aria-pressed={on} className="flex w-18 justify-center items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-1 text-xs font-semibold">{on ? <Box size={14} /> : <Eye size={14} />}{on ? "3D" : "2D"}</button>
      </div>

      <div className={cn(on ? "-mt-7 -translate-y-5" : "-mt-3", "relative min-h-0  flex-1 transition-all duration-500")} style={{ containerType: "size" }}>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="absolute inset-0 grid place-items-center" style={{ perspective: 1100, perspectiveOrigin: "50% 40%" }}>
          <div className="transform-3d" style={courtStyle}>
            <div
              className="relative h-full w-full transform-3d"
              style={{ transform: `rotateX(${cam.deg}deg) scaleY(${cam.sy})`, transition: cam.tr }}
              onTransitionEnd={schedule}
            >
              {/* Painted ground shadow — no filter, so nothing to re-rasterize during the transform. */}
              <div aria-hidden className="pointer-events-none absolute inset-[-6%]" style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(0,0,0,.5), transparent 72%)" }} />

              {/* Edge thickness only in 3D */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-full h-4 rounded-b-[20px]"
                style={{ transformOrigin: "top", transform: "rotateX(-90deg)", background: "linear-gradient(#2e2e36,#0b0b0e)", opacity: on ? 1 : 0, backfaceVisibility: "hidden", transition: reduce ? "none" : `opacity ${DUR}s` }}
              />

              {/* Floor: translateZ(0) stabilizes the overflow-hidden + radius clip on iOS during 3D→2D. */}
              <div
                className={cn(on ? "rounded-b-none! rounded-[18px]" : "rounded-[18px]", "absolute inset-0 overflow-hidden ")}
                style={{ background: "var(--free, #14141a)", transform: "translateZ(0)" }}
              >
                <svg viewBox="0 0 360 520" className="absolute inset-0 h-full w-full" aria-hidden>
                  <defs>
                    <radialGradient id="courtLight" cx="50%" cy="58%" r="62%">
                      <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="courtDepth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#000" stopOpacity="0.5" />
                      <stop offset="55%" stopColor="#000" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <rect x="0" y="0" width="360" height="520" fill="var(--free, #14141a)" />
                  <rect x="24" y="40" width="312" height="440" rx="6" fill="var(--court, #c9a15a)" />
                  <rect x="24" y="40" width="312" height="220" fill={TEAM.B} opacity=".12" />
                  <rect x="24" y="260" width="312" height="220" fill={TEAM.A} opacity=".12" />
                  <g fill="none" strokeLinecap="round" stroke="var(--courtline, #ffffff)">
                    <rect x="24" y="40" width="312" height="440" rx="6" strokeWidth="2.5" />
                    <line x1="24" x2="336" y1="187" y2="187" strokeWidth="1.5" opacity=".7" />
                    <line x1="24" x2="336" y1="333" y2="333" strokeWidth="1.5" opacity=".7" />
                    <line x1="24" x2="336" y1="260" y2="260" strokeWidth="2" />
                  </g>
                  <rect x="24" y="262" width="312" height="6" fill="#000" opacity=".2" />
                  {/* Overhead light pool (constant) */}
                  <rect x="0" y="0" width="360" height="520" fill="url(#courtLight)" />
                  {/* Depth fade — toggled by attribute, no CSS transition to conflict with the transform */}
                  <rect x="0" y="0" width="360" height="520" fill="url(#courtDepth)" opacity={on ? 1 : 0.25} />
                  <text x="180" y="26" textAnchor="middle" fontSize="12" fontWeight="600" fill={TEAM.B}>TEAM B · {count("B")}/{F.n}</text>
                  <text x="180" y="508" textAnchor="middle" fontSize="12" fontWeight="600" fill={TEAM.A}>TEAM A · {count("A")}/{F.n}</text>
                </svg>
              </div>

              {/* Net */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-[2%] bottom-1/2 h-8"
                style={{
                  ...upright(cam, true),
                  background: `linear-gradient(var(--ink),var(--ink)) top/100% 4px no-repeat, repeating-linear-gradient(90deg,${mesh} 0 1px,transparent 1px 7px), repeating-linear-gradient(0deg,${mesh} 0 1px,transparent 1px 7px), rgba(0,0,0,.12)`,
                }}
              >
                <span className="absolute -left-0.5 bottom-0 h-10 w-1 rounded bg-ink" />
                <span className="absolute -right-0.5 bottom-0 h-10 w-1 rounded bg-ink" />
              </div>

              {(["A", "B"] as Side[]).flatMap((side, si) =>
                F.pos.map((pos, pi) => {
                  const key = `${side}${pos.id}`;
                  const [x, y] = at(side, pos.x, pos.y);
                  const pid = s.court[key];
                  return (
                    <Slot
                      key={key}
                      id={key}
                      x={x}
                      y={y}
                      side={side}
                      short={pos.short}
                      p={pid ? byId[pid] : undefined}
                      active={target === key}
                      mine={pid === me}
                      cam={cam}
                      delay={ready ? 0 : 1.45 + (si * F.pos.length + pi) * 0.05}
                      reg={reg}
                      onMove={schedule}
                    />
                  );
                })
              )}
              {!reduce && ready && <Rally cam={cam} />}
            </div>
          </div>
        </motion.div>

        {/* One flat, transparent hit target per spot — no duplicates. */}
        <div ref={layerRef} className="absolute inset-0" style={{ pointerEvents: busy ? "none" : "auto" }}>
          {(["A", "B"] as Side[]).flatMap((side) =>
            F.pos.map((pos) => {
              const key = `${side}${pos.id}`;
              const pid = s.court[key];
              return (
                <button
                  key={key}
                  type="button"
                  ref={(el) => { hit.current[key] = el; }}
                  onClick={() => tap(key)}
                  aria-label={`Team ${side}, ${pos.label}, ${pid ? byId[pid]?.name ?? "occupied" : "empty"}`}
                  className="absolute left-0 top-0 touch-manipulation rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand"
                />
              );
            })
          )}
        </div>
        {msg && <div role="status" className="pointer-events-none absolute inset-x-0 top-1 flex justify-center"><span className="rounded-full bg-surface/95 px-3 py-1 text-xs text-ink shadow">{msg}</span></div>}
      </div>

      <div className="grid grid-cols-[1fr_auto_auto] gap-2 mb-3">
        <div className="relative grid grid-cols-2 rounded-2xl border border-line bg-surface p-1">
          {([["pick", "Pick position"], ["team", "Team formation"]] as const).map(([m, l]) => (
            <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`relative rounded-xl py-2 text-xs font-medium transition-colors ${mode === m ? "text-white" : "text-mute"}`}>
              {mode === m && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-xl bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{l}</span>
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
                {s.players.map((p) => (
                  <li key={p.id} data-noreveal>
                    <button onClick={() => { void place(target, p.id); setTarget(null); }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-bg">
                      <Avatar p={p} />
                      <span className="flex-1 text-sm font-medium">{p.name} <span className="text-mute">· {p.role}</span></span>
                      {placed.has(p.id) && <span className="text-xs text-mute">on court, will move</span>}
                    </button>
                  </li>
                ))}
                {s.court[target] && (
                  <li data-noreveal>
                    <button onClick={() => { void place(target, null); setTarget(null); }} className="w-full rounded-xl border border-line p-2 text-sm">Free this spot</button>
                  </li>
                )}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}