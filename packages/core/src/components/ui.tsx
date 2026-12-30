import { MiniHearse } from "./Procession";
import { STAMPS, type StampName } from "../lib/adinkra";
import { STATUS } from "../lib/format";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}
    </label>
  );
}
export function Status({ value }: { value: string }) {
  const s = STATUS[value] ?? { label: value, tone: "bg-mist" };
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}
export function Stamp({ name, className }: { name: StampName; className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden dangerouslySetInnerHTML={{ __html: STAMPS[name].art }} />;
}
/** The road between sections. The little hearse drives along it as the page scrolls. */
export const Seam = ({ className = "", still = false }: { className?: string; still?: boolean }) => (
  <div className={`seam ${className}`} aria-hidden><div className="road" />{!still && <svg viewBox="0 -50 120 51" className="traveller"><MiniHearse /></svg>}</div>
);

const CLOTH = { night: "bg-night [--ink:#fff] [--ink-strength:.055]", red: "bg-ox [--ink-strength:.15]", birisi: "bg-birisi [--ink:#000] [--ink-strength:.42]", kuntun: "bg-kuntun [--ink:#000] [--ink-strength:.42]" };
export const cloth = (c: keyof typeof CLOTH) => `cloth on-dark text-white ${CLOTH[c]}`;

export function PageHead({ title, children, stamp = "road", tone = "red" }: { title: string; children?: React.ReactNode; stamp?: StampName; tone?: keyof typeof CLOTH }) {
  return (
    <>
      <div className={`${cloth(tone)} overflow-hidden`}>
        <div className="wrap relative py-14 sm:py-20">
          <Stamp name={stamp} className="stamp absolute -right-4 top-1/2 h-56 -translate-y-1/2 text-white/12 sm:right-8 sm:h-64" />
          <h1 className="pop relative font-display text-5xl leading-none sm:text-7xl">{title}</h1>
          {children && <p className="pop relative mt-5 max-w-xl text-lg text-white/85 [animation-delay:.12s]">{children}</p>}
        </div>
      </div>
      <Seam />
    </>
  );
}
