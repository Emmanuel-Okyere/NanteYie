"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

export function SiteNav({ links }: { links: [string, string][] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const items = links.map(([href, label]) => (
    <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
      className="flex min-h-11 items-center text-[15px] font-medium text-white/80 hover:text-white aria-[current]:text-white aria-[current]:underline aria-[current]:decoration-gold aria-[current]:decoration-[3px] aria-[current]:underline-offset-8">{label}</Link>
  ));
  return (
    <>
      <nav className="hidden items-center gap-7 md:flex" aria-label="Main">{items}<Link href="/book" className="btn-primary">Book a hearse</Link></nav>
      <button className="-mr-2 p-2 md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}>{open ? <X /> : <Menu />}</button>
      {open && (
        <nav className="absolute inset-x-0 top-full border-t border-white/10 bg-night px-5 pb-5 pt-2 shadow-xl md:hidden" aria-label="Main">
          {items}<Link href="/book" className="btn-primary mt-3 w-full">Book a hearse</Link>
        </nav>
      )}
    </>
  );
}
