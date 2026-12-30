"use client";
import { useEffect, useRef, useState } from "react";

/** Green light turning from the van's roof across the section it sits in. It reveals the stamps in the cloth as it passes. */
export function Siren() {
  const ref = useRef<HTMLDivElement>(null), [on, setOn] = useState(true);
  useEffect(() => {
    const section = ref.current!.parentElement!, van = section.querySelector<HTMLElement>(".van")!, bar = van.querySelector<HTMLElement>("[data-beacon]")!;
    // offsets, not rectangles: the van may still be driving in
    const place = () => {
      let x = bar.offsetLeft, y = bar.offsetTop;
      for (let e: HTMLElement | null = van; e && e !== section; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
      section.style.setProperty("--bx", `${x}px`); section.style.setProperty("--by", `${y}px`);
    };
    const watch = new ResizeObserver(place);
    watch.observe(section);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { ref.current!.parentElement!.dataset.lights = on ? "on" : "off"; }, [on]);
  return (
    <>
      <div ref={ref} className="siren haze" aria-hidden><i /></div>
      <div className="siren stamps" aria-hidden><i /></div>
      <button type="button" onClick={() => setOn(!on)} className="absolute bottom-5 right-5 z-20 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-white/30 bg-night/70 px-4 text-sm font-semibold hover:border-white sm:right-8">
        <span className={`size-2.5 rounded-full ${on ? "bg-[#12e08a] shadow-[0_0_12px_3px_#12e08a]" : "bg-white/30"}`} aria-hidden />{on ? "Turn lights off" : "Turn lights on"}
      </button>
    </>
  );
}
