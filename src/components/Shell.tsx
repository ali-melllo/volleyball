"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { ThemeProvider, useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { BRAND } from "@/config/brand";
import { NAV } from "@/config/nav";
import { AuthProvider, useAuth } from "@/lib/auth";
import { StoreProvider, useStore } from "@/lib/store";
import BallMark from "@/components/BallMark";
import UserMenu from "@/components/UserMenu";
import Image from "next/image";

const SEL = "main :is(h1,h2,p,section,li,article,[data-reveal])";

// Global smooth appear-in-view for every section and child inside <main>.
function useReveal() {
  useEffect(() => {
    const main = document.querySelector("main"); if (!main) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
    const scan = () => document.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
      if (el.dataset.rv || el.closest("[data-noreveal]")) return;
      el.dataset.rv = "1"; el.classList.add("rv");
      el.style.transitionDelay = `${Math.min(Array.from(el.parentElement?.children ?? []).indexOf(el), 6) * 60}ms`;
      io.observe(el);
    });
    scan(); const mo = new MutationObserver(scan); mo.observe(main, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
}

function Inner({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { error } = useStore();
  useReveal();
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const toggle = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  const themeBtn = (
    <button onClick={toggle} className="rounded-full border border-line p-2.5 text-mute hover:text-ink" aria-label="Toggle theme"><Sun size={18} className="hidden dark:block" /><Moon size={18} className="dark:hidden" /></button>
  );
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-surface p-5 md:flex">
        <div className="mb-8 flex items-center gap-2 text-xl font-bold"><BallMark size={30} />{BRAND.name}</div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active(href) ? "text-white" : "text-mute hover:text-ink"}`}>
              {active(href) && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-xl bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Icon size={18} className="relative" /><span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2"><UserMenu up />{themeBtn}</div>
      </aside>
      <header className="sticky z-50 backdrop-blur-2xl top-0 pb-4 flex items-center justify-between gap-2 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:justify-end md:px-8 md:pt-4">        <div className="flex items-center text-lg gap-2 font-extrabold md:hidden">
          <Image
            alt={"volleyball"}
            src={"/icons/logo.webp"}
            height={500}
            width={500}
            className="size-10"
          />
          {BRAND.name}
          <span className="text-[10px] font-thin text-gray-500">v1.02</span>
        </div>
        <div className="flex items-center gap-2"><span className="md:hidden"><UserMenu /></span>{<span className="md:hidden">{themeBtn}</span>}</div>
      </header>
      <main className="px-4 pb-28 pt-4 md:ml-60 md:px-8 md:pb-10">
        {error && <p role="alert" className="mb-3 rounded-xl bg-gold/25 p-3 text-sm">{error}</p>}
        {children}
      </main>
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const path = usePathname(); const router = useRouter();
  const login = path === "/login";
  useEffect(() => {
    if (loading) return;
    if (!user && !login) router.replace("/login");
    if (user && login) router.replace("/");
  }, [user, loading, login, router]);
  if (loading || (!user && !login) || (user && login))
    return <div className="grid min-h-dvh place-items-center animate-bounce"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}><BallMark size={56} /></motion.div></div>;
  return login ? <>{children}</> : <StoreProvider><Inner>{children}</Inner></StoreProvider>;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  return <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="vc-theme"><AuthProvider><Gate>{children}</Gate></AuthProvider></ThemeProvider>;
}
