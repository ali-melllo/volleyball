"use client";
import Image from "next/image";
import HomeLive from "@/components/HomeLive";
import { BRAND } from "@/config/brand";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function useIsPWA() {
  const [pwa, setPwa] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const check = () =>
      setPwa(mq.matches || (window.navigator as any).standalone === true);
    check();
    mq.addEventListener?.("change", check);
    return () => mq.removeEventListener?.("change", check);
  }, []);
  return pwa;
}

export default function Page() {
  const pwa = useIsPWA();

  return (
    <section
      aria-labelledby="hero-title"
      className={cn(pwa ? "mt-0" : "-mt-10", "relative isolate flex min-h-[clamp(24rem,72svh,40rem)] flex-col justify-end overflow-hidden rounded-3xl bg-neutral-950 text-white")}
    >
      <Image
        src="/images/hero-night-court.png"
        alt="Friends gathered around a volleyball net under a lit canopy at night"
        fill
        priority
        sizes="(min-width: 768px) 80vw, 100vw"
        className="object-cover object-[50%_10%] opacity-70 "
      />

      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-black/20"
      />

      <div className="relative z-10 flex w-full min-w-0 flex-col gap-3 px-5 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-10 md:pt-16 md:pb-10">
        <h1
          id="hero-title"
          className="max-w-xl text-balance text-2xl font-bold leading-tight md:text-6xl"
        >
          {BRAND.tagline}
        </h1>
        <p className="max-w-[42ch] text-pretty text-xs text-white/80 md:text-sm">
          Pick your days, claim your spot on the court and keep the night games going.
        </p>
        <div className="mt-1">
          <HomeLive />
        </div>
      </div>
    </section>
  );
}