import { cloth, Stamp } from "@hearse/core/components/ui";
import { Van } from "./Van";

export function AuthCard({ title, children, note }: { title: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1.15fr_1fr]">
      <div className={`${cloth("red")} flex flex-col justify-between overflow-hidden max-lg:hidden`}>
        <div className="relative p-14"><Stamp name="ladder" className="h-20 text-ink" /><p className="mt-8 max-w-md font-display text-5xl leading-[1.05]">No family climbs this ladder alone.</p></div>
        <div className="drive -mb-6 -ml-[14%] w-[108%]"><Van /></div>
      </div>
      <div className="flex items-center justify-center px-5 py-16"><div className="w-full max-w-md"><h1 className="mb-7 font-display text-5xl leading-none">{title}</h1>{children}{note && <p className="mt-7 border-t border-line pt-6 text-soft">{note}</p>}</div></div>
    </div>
  );
}
