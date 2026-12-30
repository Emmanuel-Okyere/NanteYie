/** The hearse in miniature, driving right. Its wheels stand on y = 0. */
export function MiniHearse() {
  return (
    <g>
      <path d="M2 -6V-32Q3 -41 13 -41H70Q79 -41 85 -34L95 -23L112 -19Q119 -17 119 -9V-6Z" fill="#fff" stroke="#17121a" strokeOpacity=".45" strokeWidth="1.5" />
      <path d="M8 -24V-32Q9 -36 14 -36H39V-24ZM43 -24V-36H60V-24ZM64 -24V-36H70Q76 -36 80 -31L87 -24Z" fill="#1d2b28" />
      <path d="M2 -20H92L117 -14V-12L90 -14H2Z" fill="var(--color-livery)" />
      <path d="M58 -41V-46Q58 -48 60 -48H75Q77 -48 77 -46V-41Z" fill="#12b873" /><path d="M65 -48H70V-41H65Z" fill="#e8ecee" />
      <path d="M112 -17L118 -14V-11H112Z" fill="#ffe9ad" /><path d="M2 -18H5V-11H2Z" fill="#e01f3d" />
      {[24, 96].map((x) => <g key={x}><circle cx={x} cy="-8" r="8" fill="#0b090d" /><circle cx={x} cy="-8" r="4" fill="#cfd3da" /></g>)}
    </g>
  );
}

const SKIN = ["#4a2c1d", "#5d3a26", "#3b2216"];
type Look = { x: number; n: number; top: string; wrap?: string; size?: number; children?: React.ReactNode };

/** A mourner. With a wrap they wear a long cloth, without one they wear trousers. */
function Walker({ x, n, top, wrap, size = 1, children }: Look) {
  const skin = SKIN[n % 3]!;
  return (
    <g transform={`translate(${x} 0) scale(${size})`}>
      <g className={n % 2 ? "step" : "step other"}>
        <path d="M0 -26V-2H5" fill="none" stroke={wrap ? skin : "#8d8794"} strokeWidth="5" strokeLinejoin="round" className="leg" /><path d="M0 -26V-2H5" fill="none" stroke={wrap ? skin : "#b3adba"} strokeWidth="5" strokeLinejoin="round" className="leg back" />
        {wrap && <path d="M-6 -36H6L9 -7Q0 -3 -9 -7Z" fill={wrap} />}
        {wrap && <path d="M-7 -20Q0 -17 8 -20M-8 -13Q0 -10 9 -13" stroke="#000" strokeOpacity=".35" strokeWidth="1.5" fill="none" />}
        <path d="M-6 -25V-43Q-6 -49 0 -49Q6 -49 6 -43V-25Z" fill={top} />
        <circle cx="1" cy="-56" r="5.6" fill={skin} />
        {children}
      </g>
    </g>
  );
}
const scarf = (c: string) => <path d="M-6 -57Q-6 -65 1 -64Q8 -63 7 -58Q0 -61 -6 -57Z" fill={c} />;
const RED = "#c8203a", RUST = "#9a4a2f", WHITE = "#f4f1f5", GOLD = "#f0b429", BLUE = "#3d4a8c";

/** The families walk behind the hearse. They move only as the reader scrolls. */
export function Procession() {
  return (
    <div className="procession" aria-hidden>
      <svg viewBox="0 -92 900 96" className="walkers">
        <g transform="translate(772 0)"><MiniHearse /></g>
        {/* the bearers */}
        {[600, 634, 668, 702].map((x, i) => <Walker key={x} x={x} n={i} top={WHITE}><path d="M-6 -64H7M-4 -64V-69H5V-64" stroke="#e8ecee" fill="#e8ecee" strokeWidth="2" /><path d="M3 -45L9 -62" stroke={WHITE} strokeWidth="4" strokeLinecap="round" /></Walker>)}
        <g className="step"><path d="M584 -70L590 -84H706L722 -78V-70Z" fill="#8a4a22" /><path d="M590 -84H706L710 -88H594Z" fill="#b3672f" /><path d="M602 -76H626M640 -76H664M678 -76H702" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" /></g>
        {/* the elder under a state umbrella */}
        <Walker x={520} n={1} top={RED} wrap={RED}><path d="M-6 -47L7 -30" stroke="#7c0f20" strokeWidth="5" /></Walker>
        <Walker x={496} n={2} top="#6d6775"><path d="M2 -44L12 -50" stroke="#6d6775" strokeWidth="4" strokeLinecap="round" /><path d="M12 -42V-80" stroke={GOLD} strokeWidth="2" /><path d="M-22 -72Q-16 -90 12 -90Q40 -90 46 -72Z" fill={RED} /><path d="M-3 -72Q0 -90 12 -90Q24 -90 27 -72Z" fill={GOLD} /><path d="M-22 -72l5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 4 5 4 -5Z" fill={RED} /></Walker>
        {/* drummers */}
        {[430, 392].map((x, i) => <Walker key={x} x={x} n={i + 2} top={i ? RUST : BLUE}><path d="M6 -40H22L19 -20H10Z" fill="#8a4a22" /><path d="M5 -40H23" stroke={WHITE} strokeWidth="3" strokeLinecap="round" /><path d="M2 -44L13 -42" stroke={SKIN[i]} strokeWidth="3.5" strokeLinecap="round" /></Walker>)}
        {/* family */}
        <Walker x={336} n={1} top={RED} wrap={RED}>{scarf(RED)}</Walker>
        <Walker x={312} n={0} top={WHITE} wrap={BLUE}>{scarf(WHITE)}</Walker>
        <Walker x={292} n={3} size={0.66} top={RED}><path d="M4 -42L16 -50" stroke={SKIN[0]} strokeWidth="4" strokeLinecap="round" /></Walker>
        <Walker x={258} n={2} top={RUST} wrap={RUST}><path d="M-6 -47L7 -30" stroke="#5b2415" strokeWidth="5" /></Walker>
        <Walker x={228} n={1} top={RED} wrap="#6f1420">{scarf(GOLD)}</Walker>
        <Walker x={196} n={0} top={WHITE} />
        <Walker x={166} n={3} top={RED} wrap={RED}>{scarf(RED)}</Walker>
        <Walker x={132} n={2} top={BLUE} wrap={BLUE}>{scarf(BLUE)}</Walker>
        <Walker x={112} n={1} size={0.7} top={WHITE} wrap={RED} />
        <Walker x={76} n={0} top={RUST} wrap={RUST}>{scarf(RUST)}</Walker>
        <Walker x={42} n={3} top={WHITE} />
      </svg>
      <div className="road" />
    </div>
  );
}
