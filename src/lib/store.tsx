"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase, NOT_CONFIGURED } from "@/lib/supabase";
import { FORMAT_IDS, type FormatId } from "@/lib/formats";
import { useAuth } from "@/lib/auth";

export type Role = "Setter" | "Outside Hitter" | "Opposite" | "Middle Blocker" | "Libero" | "Flexible";
export type Status = "available" | "maybe" | "no";
export interface Player { id: string; name: string; nick: string; number: number; role: Role; color: string; games: number; wins: number; losses: number; mvps: number; streak: number }
export interface Day { date: string; votes: Record<string, Status>; confirmed: boolean; format: FormatId; createdBy: string | null }
export interface State { players: Player[]; days: Day[]; court: Record<string, string>; game: Day | null }

interface AvRow { day: string; player_id: string; status: Status }
interface GameRow { day: string; confirmed: boolean; format: string; created_by: string | null }
interface SlotRow { day: string; slot: string; player_id: string }
type Res = PromiseLike<{ error: { message: string } | null }>;

interface Ctx {
  s: State | null; error: string | null; me: string;
  vote: (day: string, status: Status) => void;
  confirmGame: (day: string, format: FormatId) => void; cancelGame: (day: string) => void;
  place: (slot: string, pid: string | null) => Promise<void>; setCourt: (map: Record<string, string>) => Promise<void>;
  refresh: () => Promise<void>;
}

const COLORS = ["#1f5fd1", "#f5b800", "#16a34a", "#db2777", "#7c3aed", "#0891b2", "#ea580c", "#475569"];
const dk = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nextDays = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return dk(d); });
const TABLES = ["players", "availability", "games", "court_slots"];
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [s, setS] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(supabase ? null : NOT_CONFIGURED);
  const me = user?.id ?? "";
  // Number of local changes being saved right now. While it is above zero, reloads from the database are skipped,
  // so a stale reload can never overwrite what you just tapped. The last change to finish triggers a fresh reload.
  const inflight = useRef(0);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const [pl, av, gm, cs] = await Promise.all([
      supabase.from("players").select("*").order("name"), supabase.from("availability").select("*"),
      supabase.from("games").select("*"), supabase.from("court_slots").select("*"),
    ]);
    if (inflight.current > 0) return;
    const bad = [pl, av, gm, cs].find((r) => r.error);
    if (bad?.error) { setError(bad.error.message); return; }
    const players = (pl.data ?? []) as Player[];
    if (!players.some((p) => p.id === user.id)) { // first login (or empty database): create my player row
      const row: Player = { id: user.id, name: user.username, nick: "", number: 1 + Math.floor(Math.random() * 98), role: "Flexible", color: COLORS[user.username.length % COLORS.length], games: 0, wins: 0, losses: 0, mvps: 0, streak: 0 };
      const ins = await supabase.from("players").insert(row);
      if (ins.error && ins.error.code !== "23505") { setError(ins.error.message); return; }
      players.push(row);
    }
    if (inflight.current > 0) return;
    const avs = (av.data ?? []) as AvRow[]; const games = (gm.data ?? []) as GameRow[];
    const days: Day[] = nextDays().map((date) => {
      const g = games.find((x) => x.day === date);
      return { date, confirmed: g?.confirmed ?? false, format: FORMAT_IDS.find((f) => f === g?.format) ?? "6v6", createdBy: g?.created_by ?? null,
        votes: Object.fromEntries(avs.filter((a) => a.day === date).map((a) => [a.player_id, a.status])) };
    });
    const game = days.find((d) => d.confirmed) ?? null;
    const court = Object.fromEntries(((cs.data ?? []) as SlotRow[]).filter((r) => r.day === game?.date).map((r) => [r.slot, r.player_id]));
    setS({ players, days, game, court }); setError(null);
  }, [user]);

  // Realtime sends one event PER ROW (random teams = ~24 events). Each used to trigger a full reload (4 requests),
  // which is what flooded the network. Events are now coalesced: one reload after the burst settles.
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scheduleLoad = useCallback(() => { clearTimeout(reloadTimer.current); reloadTimer.current = setTimeout(() => void load(), 400); }, [load]);

  useEffect(() => {
    if (!user) { setS(null); return; }
    void load();
    const sb = supabase; if (!sb) return;
    const ch = sb.channel(`vc-store-${user.id}`);
    TABLES.forEach((t) => ch.on("postgres_changes", { event: "*", schema: "public", table: t }, scheduleLoad));
    ch.subscribe();
    return () => { clearTimeout(reloadTimer.current); void sb.removeChannel(ch); };
  }, [user, load, scheduleLoad]);

  const run = useCallback(async (p: Res) => { const r = await p; if (r.error) setError(r.error.message); }, []);
  const track = useCallback(async (fn: () => Promise<void>) => {
    inflight.current++;
    try { await fn(); } finally { inflight.current--; scheduleLoad(); }
  }, [scheduleLoad]);

  const vote = useCallback((day: string, status: Status) => {
    const sb = supabase; if (!me || !sb) return;
    setS((p) => p && { ...p, days: p.days.map((d) => (d.date === day ? { ...d, votes: { ...d.votes, [me]: status } } : d)) });
    void track(() => run(sb.from("availability").upsert({ day, player_id: me, status })));
  }, [me, run, track]);

  // The game type (3v3 / 4v4 / 6v6) is chosen once, when the game is confirmed. Nobody can change it afterwards.
  const confirmGame = useCallback((day: string, format: FormatId) => {
    const sb = supabase; if (!sb) return;
    void track(() => run(sb.from("games").upsert({ day, confirmed: true, format, created_by: me })));
  }, [me, run, track]);

  const cancelGame = useCallback((day: string) => {
    const sb = supabase; if (!sb) return;
    void track(async () => { await run(sb.from("court_slots").delete().eq("day", day)); await run(sb.from("games").upsert({ day, confirmed: false })); });
  }, [run, track]);

  const place = useCallback(async (slot: string, pid: string | null) => {
    const day = s?.game?.date; if (!day) return;
    setS((p) => { if (!p) return p; const c = { ...p.court }; if (pid) for (const k of Object.keys(c)) if (c[k] === pid) delete c[k]; if (pid) c[slot] = pid; else delete c[slot]; return { ...p, court: c }; });
    const sb = supabase; if (!sb) return;
    await track(async () => {
      if (pid) { await run(sb.from("court_slots").delete().eq("day", day).eq("player_id", pid)); await run(sb.from("court_slots").upsert({ day, slot, player_id: pid })); }
      else await run(sb.from("court_slots").delete().eq("day", day).eq("slot", slot));
    });
  }, [s, run, track]);

  const setCourt = useCallback(async (map: Record<string, string>) => {
    const day = s?.game?.date; if (!day) return;
    setS((p) => p && { ...p, court: map });
    const sb = supabase; if (!sb) return;
    await track(async () => {
      await run(sb.from("court_slots").delete().eq("day", day));
      const rows = Object.entries(map).map(([slot, player_id]) => ({ day, slot, player_id }));
      if (rows.length) await run(sb.from("court_slots").insert(rows));
    });
  }, [s, run, track]);

  const value = useMemo<Ctx>(() => ({ s, error, me, vote, confirmGame, cancelGame, place, setCourt, refresh: load }), [s, error, me, vote, confirmGame, cancelGame, place, setCourt, load]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}