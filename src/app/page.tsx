import Image from "next/image";
import HomeLive from "@/components/HomeLive";
import { BRAND } from "@/config/brand";

export default function Page() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-black text-white">
      <Image src="/images/hero-night-court.png" alt="Friends gathered around a volleyball net under a lit canopy at night" fill priority sizes="(min-width:768px) 80vw, 100vw" className="object-cover object-[50%_65%] opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10" />
      <div className="relative px-5 pb-6 pt-40 md:px-10 md:pt-56">
        <h1 className="max-w-xl text-4xl font-bold leading-tight md:text-6xl">{BRAND.tagline}</h1>
        <p className="mt-3 max-w-md text-sm text-white/80">Pick your days, claim your spot on the court and keep the night games going.</p>
        <HomeLive />
      </div>
    </div>
  );
}
