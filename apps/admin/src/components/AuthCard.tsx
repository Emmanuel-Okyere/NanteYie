import { Stamp } from "@hearse/core/components/ui";
import { getSettings } from "@hearse/core/lib/settings";

export async function AuthCard({ title, children, note }: { title: string; note?: React.ReactNode; children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <main className="grid min-h-dvh lg:grid-cols-[22rem_1fr]">
      <div className="on-dark flex items-center gap-4 bg-night px-6 py-6 text-white lg:flex-col lg:items-start lg:justify-between lg:p-10">
        <Stamp name="ladder" className="h-10 shrink-0 text-gold lg:h-16" />
        <p className="font-display text-xl leading-tight lg:text-4xl">{s.name}<span className="mt-1 block font-sans text-sm font-medium text-white/75 lg:text-base">Staff only</span></p>
      </div>
      <div className="flex items-center justify-center px-5 py-14"><div className="w-full max-w-md"><h1 className="mb-7 font-display text-4xl leading-none">{title}</h1>{children}{note && <p className="mt-7 border-t border-line pt-6 text-soft">{note}</p>}</div></div>
    </main>
  );
}
