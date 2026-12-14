"use client";
import { useState } from "react";
import { Check, HelpCircle, X } from "lucide-react";
import Avatar from "@/components/Avatar";
import { AnimatedList } from "@/components/ui/animated-list";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { FORMATS, FORMAT_IDS } from "@/lib/formats";
import { useStore, type Day, type Player, type Status } from "@/lib/store";

const OPTS: { v: Status; label: string; Icon: typeof Check; cls: string }[] = [
  { v: "available", label: "Available", Icon: Check, cls: "bg-ok text-white" },
  { v: "maybe", label: "Maybe", Icon: HelpCircle, cls: "bg-gold text-black" },
  { v: "no", label: "Can't", Icon: X, cls: "bg-volt text-white" },
];
const n = (d: Day, st: Status) => Object.values(d.votes).filter((v) => v === st).length;

function DayCard({ d, best, players, me }: { d: Day; best: boolean; players: Player[]; me: string }) {
  const { vote, confirmGame, cancelGame } = useStore();
  const [pick, setPick] = useState(false);
  const mine = d.votes[me];
  const pending = players.filter((p) => !d.votes[p.id]);
  return (
    <div className={`rounded-2xl border bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl p-4 ${best ? "border-brand" : "border-line"}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-semibold">
            {new Date(d.date + "T12:00:00").toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </div>
          <div className="text-xs text-mute">
            {n(d, "available")} available · {n(d, "maybe")} maybe · {n(d, "no")} can’t · {pending.length} waiting
          </div>
        </div>
        {d.confirmed ? (
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-ok px-3 py-1.5 text-xs font-semibold text-white">
              Game · {FORMATS[d.format].label}
            </span>
            {d.createdBy === me && (
              <button onClick={() => cancelGame(d.date)} className="rounded-full border border-line px-3 py-1.5 text-xs">
                Cancel
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={() => setPick(!pick)}
            aria-expanded={pick}
            className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-semibold"
          >
            Confirm game
          </button>
        )}
      </div>
      {pick && !d.confirmed && (
        <div className="mt-3 rounded-xl bg-bg p-3">
          <p className="mb-2 text-xs text-mute">Choose the game type. It cannot be changed after confirming.</p>
          <div className="grid grid-cols-3 gap-2">
            {FORMAT_IDS.map((f) => (
              <button
                key={f}
                onClick={() => {
                  confirmGame(d.date, f);
                  setPick(false);
                }}
                className="rounded-xl bg-brand py-2 text-sm font-semibold text-white active:scale-95"
              >
                {FORMATS[f].label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 flex gap-4 -space-x-2">
        {players
          .filter((p) => d.votes[p.id] === "available")
          .map((p) => (
            <span key={p.id} className="rounded-full ring-2 ring-surface">
              <span className="text-xs bg-brand line-clamp-1 max-w-20 px-2 py-1 rounded-2xl [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl">
                {p.name}
              </span>
            </span>
          ))}
      </div>
      {pending.length > 0 && (
        <p className="mt-2 text-xs text-mute">Not answered: {pending.map((p) => p.name).join(", ")}</p>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Your availability">
        {OPTS.map(({ v, label, Icon, cls }) => (
          <button
            key={v}
            role="radio"
            aria-checked={mine === v}
            onClick={() => vote(d.date, v)}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition active:scale-95 ${
              mine === v ? cls : "border border-line text-mute"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Schedule() {
  const { s, me } = useStore();
  if (!s)
    return (
      <div className="mx-auto max-w-3xl">
        <HeadingSkeleton />
        <div className="mt-4">
          <ListSkeleton count={4} className="h-44" />
        </div>
      </div>
    );
  const bestDate = [...s.days].sort((a, b) => n(b, "available") - n(a, "available"))[0]?.date;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Who can play this week?</h1>
      <p className="mb-4 text-sm text-mute">Tap your answer for each day. Everyone sees updates live.</p>
      <AnimatedList delay={320} className="gap-3">
        {s.days.map((d) => (
          <DayCard key={d.date} d={d} best={d.date === bestDate && n(d, "available") > 0} players={s.players} me={me} />
        )).reverse()}
      </AnimatedList>
    </div>
  );
}