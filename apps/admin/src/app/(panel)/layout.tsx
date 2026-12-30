import Link from "next/link";
import { AdminNav } from "@/components/AdminNav";
import { Seam, Stamp } from "@hearse/core/components/ui";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { appUrl } from "@hearse/core/lib/mail";
import { getSettings } from "@hearse/core/lib/settings";
import { logout } from "@hearse/core/lib/auth-actions";
import { WAITING } from "./queries";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  const [s, waiting, enquiries] = await Promise.all([getSettings(), db.booking.count({ where: WAITING() }), db.enquiry.count({ where: { handled: false } })]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="on-dark bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-6 py-5"><Link href="/" className="flex items-center gap-3 font-display text-lg leading-tight"><Stamp name="ladder" className="h-9 shrink-0 text-gold" />{s.name}</Link></div>
        <Seam still className="mb-3" />
        <AdminNav links={[["/", "Today"], ["/bookings", "Bookings", waiting], ["/hearses", "Hearses"], ["/services", "Services"], ["/enquiries", "Enquiries", enquiries], ["/messages", "Messages"], ...(u.isOwner ? [["/places", "Places"], ["/staff", "Staff"], ["/settings", "Settings"]] as [string, string][] : [])]} />
        <a href={appUrl("/")} target="_blank" rel="noreferrer" className="block px-6 pb-4 text-sm text-white/75 hover:text-white lg:mt-auto">Open the website</a>
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-6 py-4 text-sm"><Link href="/account" className="truncate hover:underline">{u.name}</Link><form action={logout}><button className="cursor-pointer text-white/75 hover:text-white">Sign out</button></form></div>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-10">{children}</main>
    </div>
  );
}
