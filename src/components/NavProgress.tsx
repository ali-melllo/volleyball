"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

// Playful route progress: a bar fills while a volleyball bounces and rolls along it.
export default function NavProgress() {
  const path = usePathname();
  const on = useRef(false);
  const [p, setP] = useState(0); const [show, setShow] = useState(false);
  useEffect(() => {
    if (!on.current) return;
    setP(100); const t = setTimeout(() => { on.current = false; setShow(false); setP(0); }, 550);
    return () => clearTimeout(t);
  }, [path]);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const a = (e.target as Element).closest("a");
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      on.current = true; setShow(true); setP(75);
    };
    document.addEventListener("click", h, true);
    return () => document.removeEventListener("click", h, true);
  }, []);
  const dur = p === 75 ? 1.4 : 0.3;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-[60] h-1.5">
      <motion.div className="h-full rounded-r-full bg-linear-to-r from-brand via-gold to-brand" initial={false} animate={{ width: `${p}%`, opacity: show ? 1 : 0 }} transition={{ duration: dur, ease: "easeOut" }} />
      <motion.span className="absolute -top-1.5 text-xl leading-none" style={{ x: "-50%" }} initial={false} animate={{ left: `${p}%`, rotate: p * 8, opacity: show ? 1 : 0, y: [0, -5, 0] }} transition={{ duration: dur, y: { repeat: Infinity, duration: 0.5 } }}>🏐</motion.span>
    </div>
  );
}
