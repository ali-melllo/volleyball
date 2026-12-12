"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { NAV } from "@/config/nav";

// Rendered in the root layout, outside the page shell, so it never re-mounts between routes.
export default function BottomNav() {
  const path = usePathname();
  if (path === "/login") return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      <div className="grid grid-cols-6">
        {NAV.map(({ href, label, Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className="relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium">
              {on && <motion.span layoutId="nav-pill" className="absolute inset-x-1.5 inset-y-1 rounded-2xl bg-brand/15" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
              <motion.span className={`relative ${on ? "text-brand" : "text-mute"}`} animate={{ y: on ? -2 : 0, scale: on ? 1.2 : 1, rotate: on ? [0, -14, 10, 0] : 0 }} transition={{ duration: 0.45 }}><Icon size={20} /></motion.span>
              <span className={`relative transition-colors ${on ? "text-brand" : "text-mute"}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
