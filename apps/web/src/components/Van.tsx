/** Ends of the roof bar, near side then far side, in the photo's own pixels */
const across = (t: number, top: boolean) => `${546 + 304 * t} ${top ? -52 + 66 * t : 34 + 46 * t}`;
const face = (a: number, b: number) => `M${across(a, true)}L${across(b, true)}L${across(b, false)}L${across(a, false)}Z`;

/** Our van in its green livery (scripts/livery.ts). Wheels turn as it arrives, the green is painted on, then the lights come up. */
export function Van({ beam = false }: { beam?: boolean }) {
  return (
    <div className="van">
      {beam && <span className="beam lit pointer-events-none max-lg:hidden" aria-hidden />}
      <svg className="shadow" viewBox="0 0 1500 845" aria-hidden><filter id="van-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="16" /></filter><path d="M40 565L170 600L700 705L860 850L960 850L1060 800L1420 740L1500 650L900 560Z" fill="#000" opacity=".85" filter="url(#van-blur)" /></svg>
      {/* The bar stands behind the roofline, so the photo hides its feet */}
      <svg className="bar" viewBox="0 0 1500 845" aria-hidden>
        <defs>
          <linearGradient id="bar-lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ff0c0" /><stop offset=".16" stopColor="#1fae70" /><stop offset=".5" stopColor="#077a49" /><stop offset=".56" stopColor="#0a9a5e" /><stop offset="1" stopColor="#04331f" /></linearGradient>
          <linearGradient id="bar-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor="#aeb6bd" /><stop offset=".5" stopColor="#5c646c" /><stop offset=".6" stopColor="#d5dade" /><stop offset="1" stopColor="#4a5057" /></linearGradient>
        </defs>
        <path d="M512 -36Q514 -48 526 -50L546 -52V40L512 44Z" fill="#045a36" /><path d="M518 -34L540 -39V20L518 24Z" fill="#0b7d4c" />
        <path d={face(0, 0.37)} fill="url(#bar-lens)" /><path d={face(0.63, 1)} fill="url(#bar-lens)" /><path d={face(0.37, 0.63)} fill="url(#bar-chrome)" />
        {Array.from({ length: 27 }, (_, i) => i / 27).map((t) => <path key={t} d={`M${across(t, true)}L${across(t, false)}`} stroke={t > 0.37 && t < 0.63 ? "#2a3036" : "#043d25"} strokeOpacity={t > 0.37 && t < 0.63 ? 0.75 : 0.35} strokeWidth="2.5" />)}
        <path d={`M526 -50L${across(0, true)}L${across(1, true)}`} fill="none" stroke="#e9fff5" strokeOpacity=".75" strokeWidth="3" strokeLinejoin="round" />
        <path d={`M512 6L546 -1L850 58`} fill="none" stroke="#e8ecee" strokeWidth="5" />
      </svg>
      <img className="body" src="/img/van.webp" alt="White hearse van with a green light bar on the roof, a green sash of adinkra symbols, and Nante Yie Hearse Services lettered along its side" width={1500} height={845} fetchPriority="high" />
      <img className="livery" src="/img/livery.webp" alt="" width={1500} height={845} />
      <span className="gleam" aria-hidden />
      <span className="wheel rear" aria-hidden /><span className="wheel front" aria-hidden />
      <span className="shade" aria-hidden /><span className="lamp lit" aria-hidden />
      <svg className="flare" viewBox="0 0 1500 845" aria-hidden>
        <defs><radialGradient id="flare"><stop offset="0" stopColor="#f2fff9" /><stop offset=".1" stopColor="#8dffcb" /><stop offset=".3" stopColor="#14d885" stopOpacity=".55" /><stop offset="1" stopColor="#07945a" stopOpacity="0" /></radialGradient></defs>
        <g className="flash"><ellipse cx="602" cy="-8" rx="190" ry="150" fill="url(#flare)" /></g>
        <g className="flash far"><ellipse cx="796" cy="32" rx="170" ry="135" fill="url(#flare)" /></g>
      </svg>
      <span data-beacon className="left-[46%] top-0" aria-hidden />
    </div>
  );
}
