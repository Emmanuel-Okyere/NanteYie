import { STAMPS, type StampName } from "../lib/adinkra";
import { cloth, Stamp } from "./ui";

/** Side view of a hearse, shown until real photos are uploaded */
export function HearseArt({ color = "#1d1c21", type = "Saloon", className }: { color?: string; type?: string; className?: string }) {
  const roof = type === "Coach" || type === "Van" ? 30 : 60, lift = type === "SUV" ? -9 : 0, id = `h${color.slice(1)}${type}`;
  return (
    <svg viewBox="0 0 640 225" className={className} role="img" aria-label={`Drawing of a ${type.toLowerCase()} hearse`}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".22" stopColor="#fff" stopOpacity=".05" /><stop offset=".58" stopColor="#fff" stopOpacity=".2" /><stop offset=".63" stopColor="#000" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3f6fb" /><stop offset=".45" stopColor="#aab6c9" /><stop offset=".5" stopColor="#dbe3ee" /><stop offset="1" stopColor="#7f8ca3" /></linearGradient>
      </defs>
      <ellipse cx="322" cy="205" rx="300" ry="9" fill="#000" opacity=".5" />
      <g transform={`translate(0 ${lift})`}>
        {[color, `url(#${id}b)`].map((f) => <path key={f} d={`M26 180V${roof + 28}Q28 ${roof} 60 ${roof}H388Q412 ${roof} 428 ${roof + 13}L482 110L572 121Q608 127 612 152L614 178Q614 187 602 187H40Q26 187 26 180Z`} fill={f} />)}
        <path d={`M44 ${roof + 21}Q44 ${roof + 13} 54 ${roof + 13}H296V116H44Z`} fill={`url(#${id}g)`} />
        <path d="M80 114V101L94 93H254L268 101V114Z" fill="#5b2d17" /><path d="M80 101H268M94 93L90 101M254 93L258 101" stroke="#b9784a" strokeWidth="2" /><path d="M110 107H138M160 107H188M210 107H238" stroke="#f0c878" strokeWidth="3" strokeLinecap="round" />
        <path d={`M44 ${roof + 13}H84Q50 ${roof + 42} 44 116ZM296 ${roof + 13}H258Q290 ${roof + 42} 296 116Z`} fill="#fff" opacity=".92" />
        <path d={`M310 116V${roof + 13}H384Q402 ${roof + 13} 415 ${roof + 25}L460 116Z`} fill={`url(#${id}g)`} /><path d={`M374 116V${roof + 13}`} stroke={color} strokeWidth="8" />
        <path d="M28 133H608" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" /><path d="M303 120V183M376 120V181M466 120L459 180" stroke="#000" strokeOpacity=".35" strokeWidth="2" fill="none" />
        <path d="M318 143H338M390 143H410" stroke="#fff" strokeOpacity=".8" strokeWidth="4" strokeLinecap="round" />
        <path d="M580 129Q606 134 609 149H586Z" fill="#fff3cd" /><rect x="26" y="138" width="9" height="22" rx="2" fill="#e01f3d" /><path d="M602 179H618M22 179H40" stroke="#c9c9d2" strokeWidth="6" strokeLinecap="round" />
      </g>
      {[118, 518].map((x) => (
        <g key={x}><circle cx={x} cy="177" r="30" fill="#0b090d" /><circle cx={x} cy="177" r="20" fill="#d3d5de" />{[0, 45, 90, 135].map((a) => <path key={a} d={`M${x} 159V195`} transform={`rotate(${a} ${x} 177)`} stroke="#6b6b78" strokeWidth="4" />)}<circle cx={x} cy="177" r="6" fill="#24222b" /></g>
      ))}
    </svg>
  );
}

const TONES = ["red", "birisi", "kuntun"] as const, NAMES = Object.keys(STAMPS) as StampName[];
/** A photo when there is one, else the drawing laid on one of the three mourning cloths */
export function HearsePicture({ hearse, className = "" }: { hearse: { name: string; type: string; color: string; images: { key: string }[] }; className?: string }) {
  const img = hearse.images[0], n = [...hearse.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  if (img) return <div className={`aspect-[16/10] overflow-hidden bg-mist ${className}`}><img src={`/api/files/${img.key}`} alt={hearse.name} className="h-full w-full object-cover transition-transform duration-700 ease-arrive group-hover:scale-105" loading="lazy" /></div>;
  return (
    <div className={`${cloth(TONES[n % 3]!)} flex aspect-[16/10] items-center overflow-hidden ${className}`} style={{ "--cloth-size": "430px" } as React.CSSProperties}>
      <Stamp name={NAMES[n % NAMES.length]!} className="absolute left-1/2 top-1/2 h-[82%] -translate-x-1/2 -translate-y-1/2 text-white/10" />
      <HearseArt type={hearse.type} color={hearse.color} className="relative mt-[8%] w-full px-[6%] transition-transform duration-700 ease-arrive group-hover:translate-x-3" />
    </div>
  );
}
