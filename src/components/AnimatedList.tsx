"use client";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function AnimatedList<T>({ items, keyOf, render, className = "" }: { items: T[]; keyOf: (t: T) => string; render: (t: T, i: number) => ReactNode; className?: string }) {
  return (
    <ul className={className}>
      <AnimatePresence initial={false}>
        {items.map((it, i) => (
          <motion.li key={keyOf(it)} data-noreveal layout initial={{ opacity: 0, y: 28, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            viewport={{ once: true, amount: 0.15 }} whileHover={{ scale: 1.01 }} transition={{ type: "spring", stiffness: 260, damping: 26, delay: Math.min(i, 6) * 0.05 }}>
            {render(it, i)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
