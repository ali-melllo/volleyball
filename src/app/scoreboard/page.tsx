"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Minus, Plus, RotateCcw, Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { HeadingSkeleton } from "@/components/Skeletons";
import { useStore } from "@/lib/store";
import Skeleton from "@/components/Skeleton";

type Side = "A" | "B";
interface Match { a: number; b: number; set: number; sets: { a: number; b: number }[]; setsToWin: 2 | 3; winner: Side | null }
const INIT: Match = { a: 0, b: 0, set: 1, sets: [], setsToWin: 2, winner: null };
const target = (m: Match) => (m.set === m.setsToWin * 2 - 1 ? 15 : 25);

function score(m: Match, side: Side, d: 1 | -1): Match {
  if (m.winner) return m;
  const a = side === "A" ? Math.max(0, m.a + d) : m.a;
  const b = side === "B" ? Math.max(0, m.b + d) : m.b;
  const t = target(m);
  if ((a >= t || b >= t) && Math.abs(a - b) >= 2) {
    const sets = [...m.sets, { a, b }];
    const wa = sets.filter((x) => x.a > x.b).length; const wb = sets.length - wa;
    const winner: Side | null = wa === m.setsToWin ? "A" : wb === m.setsToWin ? "B" : null;
    return { ...m, a: winner ? a : 0, b: winner ? b : 0, sets, set: winner ? m.set : m.set + 1, winner };
  }
  return { ...m, a, b };
}

function Half({ n, bottom, flap }: { n: number; bottom?: boolean; flap?: boolean }) {
  const pos = flap ? "inset-0" : bottom ? "inset-x-0 bottom-0 h-1/2" : "inset-x-0 top-0 h-1/2";
  return (
    <div className={`absolute overflow-hidden bg-[#1c1c22] ${pos} ${bottom ? "rounded-b-lg" : "rounded-t-lg"}`} style={{ backfaceVisibility: "hidden" }}>
      <div className="flex h-[200%] items-center justify-center font-bold text-white text-[min(11vw,5rem)]" style={{ transform: bottom ? "translateY(-50%)" : undefined }}>{n}</div>
    </div>
  );
}

// One mechanical flip-card digit: the top flap falls, revealing the new number.
function Flip({ value }: { value: number }) {
  const [prev, setPrev] = useState(value); const [cur, setCur] = useState(value);
  useEffect(() => { if (value !== cur) { setPrev(cur); setCur(value); } }, [value, cur]);
  return (
    <div className="relative aspect-2/3 w-[16vw] max-w-24 perspective-[700px]">
      <Half n={cur} /><Half n={prev} bottom />
      {prev !== cur && (
        <>
          <motion.div key={`t${cur}`} className="absolute inset-x-0 top-0 h-1/2" style={{ transformOrigin: "bottom" }} initial={{ rotateX: 0 }} animate={{ rotateX: -90 }} transition={{ duration: 0.22, ease: "easeIn" }}><Half n={prev} flap /></motion.div>
          <motion.div key={`b${cur}`} className="absolute inset-x-0 bottom-0 h-1/2" style={{ transformOrigin: "top" }} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} transition={{ duration: 0.22, delay: 0.22, ease: "easeOut" }} onAnimationComplete={() => setPrev(cur)}><Half n={cur} bottom flap /></motion.div>
        </>
      )}
      <div className="absolute inset-x-0 top-1/2 h-px bg-black/70" />
    </div>
  );
}

const Digits = ({ n }: { n: number }) => <div className="flex gap-1">{String(Math.min(n, 99)).padStart(2, "0").split("").map((d, i) => <Flip key={i} value={Number(d)} />)}</div>;

export default function Scoreboard() {
  const { s } = useStore();
  const [m, setM] = useState<Match>(INIT);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    const sb = supabase; if (!sb) return;
    void sb.from("live_match").select("state").eq("id", "main").maybeSingle().then((r) => { if (r.error) setNote(`Could not load the score: ${r.error.message}`); if (r.data) setM((r.data as { state: Match }).state); setReady(true); });
    const ch = sb.channel("vc-live").on("postgres_changes", { event: "*", schema: "public", table: "live_match" }, (p) => { const row = p.new as { state?: Match }; if (row.state) setM(row.state); }).subscribe();
    return () => { void sb.removeChannel(ch); };
  }, []);

  const reload = useCallback(async () => {
    const r = await supabase?.from("live_match").select("state").eq("id", "main").maybeSingle();
    if (r?.data) setM((r.data as { state: Match }).state);
  }, []);
  // Reset / best-of changes are written to the shared database row.
  const push = useCallback(async (n: Match) => {
    setM(n); if (!supabase) return;
    const { error } = await supabase.from("live_match").upsert({ id: "main", state: n, updated_at: new Date().toISOString() });
    if (error) { setNote(`Could not save the score: ${error.message}`); void reload(); }
  }, [reload]);
  // Points are applied inside the database (live_score) so simultaneous taps never overwrite each other.
  const bump = useCallback(async (side: Side, d: 1 | -1) => {
    setM((prev) => score(prev, side, d)); if (!supabase) return;
    const { data, error } = await supabase.rpc("live_score", { p_side: side, p_delta: d });
    if (error) { setNote(`Could not save the point: ${error.message}. Re-run supabase/schema.sql.`); void reload(); return; }
    setM(data as Match);
  }, [reload]);
  const wins = (side: Side) => m.sets.filter((x) => (side === "A" ? x.a > x.b : x.b > x.a)).length;

  const save = async () => {
    if (!s || !m.winner || !supabase) return;
    const win = m.winner; let touched = 0;
    for (const [slot, id] of Object.entries(s.court)) {
      const p = s.players.find((x) => x.id === id); if (!p) continue;
      const won = slot[0] === win;
      await supabase.from("players").update({ games: p.games + 1, wins: p.wins + (won ? 1 : 0), losses: p.losses + (won ? 0 : 1) }).eq("id", id); touched++;
    }
    setNote(touched ? `Result saved to ${touched} players on the court.` : "Nobody was on the court, so no player stats changed.");
    push(INIT);
  };

  if (!ready) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4 grid grid-cols-2 gap-3"><Skeleton className="h-64 rounded-3xl" /><Skeleton className="h-64 rounded-3xl" /></div></div>;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Live scoreboard</h1>
      <p className="mb-4 text-sm text-mute">Set {m.set} · first to {target(m)}, win by 2. Anyone with this page open sees points live.</p>
      <div className="grid grid-cols-2 gap-3 rounded-3xl bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl p-3 sm:p-6">
        {(["A", "B"] as Side[]).map((side) => (
          <div key={side} className="flex flex-col items-center gap-3 rounded-2xl p-2">
            <div className="text-sm font-semibold" style={{ color: side === "A" ? "#ffd21f" : "#5b8cff" }}>TEAM {side} · {wins(side)} sets</div>
            <Digits n={side === "A" ? m.a : m.b} />
            <div className="flex gap-2">
              <button aria-label={`Remove point Team ${side}`} onClick={() => void bump(side, -1)} className="rounded-full border border-white/20 p-3 text-white active:scale-90"><Minus size={18} /></button>
              <button aria-label={`Add point Team ${side}`} onClick={() => void bump(side, 1)} className="rounded-full bg-brand p-3 text-white active:scale-90"><Plus size={22} /></button>
            </div>
          </div>
        ))}
      </div>
      {m.winner && <p className="mt-3 rounded-xl bg-ok/20 p-3 text-center font-semibold">Team {m.winner} wins the match!</p>}
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Set history">{m.sets.map((x, i) => <span key={i} className="rounded-full border border-line px-3 py-1 text-sm">Set {i + 1}: {x.a}–{x.b}</span>)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        {([2, 3] as const).map((k) => <button key={k} disabled={m.sets.length > 0} onClick={() => push({ ...m, setsToWin: k })} aria-pressed={m.setsToWin === k} className={`rounded-full px-4 py-2 text-sm ${m.setsToWin === k ? "bg-ink text-bg" : "border border-line text-mute"} disabled:opacity-50`}>Best of {k * 2 - 1}</button>)}
        <button onClick={() => push(INIT)} className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm"><RotateCcw size={16} />New match</button>
        {m.winner && <button onClick={() => void save()} className="flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"><Save size={16} />Save result to crew stats</button>}
      </div>
      {note && <p className="mt-3 text-sm text-mute" role="status">{note}</p>}
    </div>
  );
}
