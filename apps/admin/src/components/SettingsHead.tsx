import Link from "next/link";

const TABS = [["/settings", "Business"], ["/settings/booking", "Booking and distance"], ["/settings/words", "Home page words"]] as const;
export function SettingsHead({ at }: { at: (typeof TABS)[number][0] }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-3xl">Settings</h1>
      <nav aria-label="Settings" className="mt-4 flex gap-6 overflow-x-auto border-b border-line">
        {TABS.map(([href, t]) => <Link key={href} href={href} aria-current={href === at ? "page" : undefined} className="-mb-px flex min-h-11 shrink-0 items-center border-b-3 border-transparent font-semibold text-soft hover:text-ink aria-[current]:border-ox aria-[current]:text-ink">{t}</Link>)}
      </nav>
    </header>
  );
}
