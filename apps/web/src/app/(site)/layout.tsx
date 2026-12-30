import Link from "next/link";
import { db } from "@hearse/core/lib/db";
import { getUser } from "@hearse/core/lib/auth";
import { getSettings } from "@hearse/core/lib/settings";
import { displayPhone } from "@hearse/core/lib/phone";
import { SiteNav } from "@/components/SiteNav";
import { cloth, Seam, Stamp } from "@hearse/core/components/ui";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, services, hearses, u] = await Promise.all([getSettings(), db.service.count({ where: { published: true } }), db.hearse.count({ where: { published: true } }), getUser()]);
  const links: [string, string][] = [["/hearses", hearses === 1 ? "Our hearse" : "Hearses"], ...(services ? [["/services", "Services"] as [string, string]] : []), ["/contact", "Contact"], u ? ["/account", "Your bookings"] : ["/login", "Sign in"]];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="on-dark sticky top-0 z-40 bg-night text-white">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
          <Link href="/" className="group flex min-w-0 items-center gap-3">
            {s.logoKey ? <img src={`/api/files/${s.logoKey}`} alt="" className="h-10 w-auto" /> : <Stamp name="ladder" className="h-9 shrink-0 text-gold transition-transform duration-500 group-hover:-translate-y-0.5" />}
            <span className="truncate font-display text-[1.05rem] leading-tight sm:text-xl">{s.name}</span>
          </Link>
          <SiteNav links={links} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <Seam />
      <footer className={`${cloth("night")} overflow-hidden text-white/80`}>
        <div className="wrap grid gap-10 py-14 sm:grid-cols-[2fr_1fr_1.4fr]">
          <div><p className="font-display text-4xl leading-tight text-white">{s.name}</p><p className="mt-2 max-w-xs">{s.tagline}</p></div>
          <ul className="space-y-2">{links.map(([h, l]) => <li key={h}><Link className="hover:text-white" href={h}>{l}</Link></li>)}</ul>
          <div className="space-y-2">
            {s.phone && <p><a className="hover:text-white" href={`tel:${s.phone}`}>{displayPhone(s.phone)}</a></p>}
            {s.email && <p><a className="break-all hover:text-white" href={`mailto:${s.email}`}>{s.email}</a></p>}
            {s.address && <p className="whitespace-pre-line">{s.address}</p>}
          </div>
        </div>
        <div className="wrap border-t border-white/10 py-5 text-sm">© {new Date().getFullYear()} {s.name}</div>
      </footer>
    </div>
  );
}
