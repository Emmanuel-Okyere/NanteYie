"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function AdminNav({ links }: { links: [string, string, number?][] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
      {links.map(([href, label, n]) => (
        <Link key={href} href={href} aria-current={(href === "/" ? path === href : path.startsWith(href)) ? "page" : undefined}
          className="flex min-h-10 shrink-0 items-center justify-between gap-3 rounded-md px-3 text-[15px] font-medium text-white/75 hover:bg-white/10 hover:text-white aria-[current]:bg-white aria-[current]:text-ink">
          {label}{!!n && <span className="rounded bg-ox px-1.5 text-xs font-semibold leading-5 text-white">{n}</span>}
        </Link>
      ))}
    </nav>
  );
}
