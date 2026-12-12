import type { Player } from "@/lib/store";

export default function Avatar({ p, size = 36 }: { p: Player; size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: p.color, fontSize: size * 0.4 }} title={p.name}>
      {p.name[0]}
    </span>
  );
}
