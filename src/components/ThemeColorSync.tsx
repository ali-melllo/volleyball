"use client";
import { useEffect } from "react";

export default function ThemeColorSync() {
  useEffect(() => {
    const apply = () => {
      const root = document.documentElement;
      // Resolve the live --bg value, not a hardcoded hex
      const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
      if (!bg) return;

      // Ensure exactly one theme-color meta tag
      const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
      let meta = metas[0];
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
      }
      // Remove duplicates so the first one is the only one
      metas.forEach((m, i) => { if (i > 0) m.remove(); });

      meta.content = bg;
      root.style.backgroundColor = bg; // helps iOS standalone
    };

    apply();

    // Re-run whenever .dark / .light is toggled
    const obs = new MutationObserver(apply);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Re-run when the PWA resumes (some Android builds re-read on resume)
    const onVisible = () => { if (document.visibilityState === "visible") apply(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", apply);

    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", apply);
    };
  }, []);

  return null;
}