"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import BallMark from "@/components/BallMark";
import { BRAND } from "@/config/brand";
import { useAuth } from "@/lib/auth";
import { NOT_CONFIGURED, supabase } from "@/lib/supabase";
import { PWAInstallModal } from "@/components/Pwa";

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(supabase ? null : NOT_CONFIGURED);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const name = u.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(name)) { setErr("Username: 3–20 letters, numbers or underscores."); return; }
    if (p.length < 6) { setErr("Password needs at least 6 characters."); return; }
    setBusy(true);
    const msg = await (mode === "in" ? signIn(name, p) : signUp(name, p));
    setBusy(false); if (msg) setErr(msg);
  };
  const field =
  "w-full rounded-2xl border border-line bg-bg py-3.5 pl-11 pr-4 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15 md:text-sm";
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-2">
     <PWAInstallModal />

      <div className="relative h-70 lg:h-auto">
        <Image src="/images/hero-night-court.png" alt="" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-[50%_60%]" />
        
        <div className="absolute inset-0 hidden dark:block bg-linear-to-t from-bg via-bg/50 to-bg/30" />
        <div className="absolute inset-x-0 top-0 bg-linear-to-b h-40 from-bg via-bg/30 dark:via-bg/50 to-transparent dark:to-bg/30" />
      

        <div className="relative flex h-full flex-col justify-center p-6 text-white z-20 lg:p-12">   
          <div className="mb-3 flex items-center gap-3"><BallMark size={44} /><span className="text-2xl font-bold">{BRAND.name}</span></div>
          <h1 className="text-3xl font-bold leading-tight lg:text-5xl">{BRAND.tagline}</h1>
          <p className="mt-2 max-w-sm text-sm text-white/75">Your crew’s private court: plan games, claim your spot and keep score.</p>
          <p className="mt-4 text-xs tracking-[0.3em] text-gold">繋がる　それが、バレーボール</p>
        </div>
      </div>
      <div className="relative -mt-6 flex items-center justify-center rounded-t-3xl bg-bg px-5 py-8 lg:mt-0 lg:rounded-none">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-sm">
          <div className="relative mb-6 grid grid-cols-2 rounded-2xl bg-surface p-1 shadow-sm ring-1 ring-line" role="tablist">
            {([["in", "Log in"], ["up", "Sign up"]] as const).map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(null); }} className={`relative z-10 rounded-xl py-2.5 text-sm font-semibold transition-colors ${mode === m ? "text-black" : "text-mute"}`}>
                {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-xl bg-gold" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}{l}
              </button>
            ))}
          </div>
          <h2 className="text-2xl font-bold">{mode === "in" ? "Welcome back" : "Join the crew"}</h2>
          <p className="mb-6 mt-1 text-sm text-mute">{mode === "in" ? "Log in to see who’s playing tonight." : "Pick a username and password. No email needed."}</p>
          <form onSubmit={(e) => void submit(e)} className="space-y-3">
            <label className="relative block"><span className="sr-only">Username</span><User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
              <input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" placeholder="Username" className={field} /></label>
            <label className="relative block"><span className="sr-only">Password</span><Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
              <input value={p} onChange={(e) => setP(e.target.value)} type={show ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Password" className={`${field} pr-12`} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mute hover:text-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></label>
            <AnimatePresence>{err && <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">{err}</motion.p>}</AnimatePresence>
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60">
              {busy && <Loader2 size={18} className="animate-spin" />}{mode === "in" ? "Log in" : "Create account"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
