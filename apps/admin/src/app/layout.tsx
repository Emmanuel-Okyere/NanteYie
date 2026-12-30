import type { Metadata, Viewport } from "next";
import { fonts } from "@hearse/core/lib/fonts";
import { getSettings } from "@hearse/core/lib/settings";
import "./globals.css";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#140f18" };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: `Admin | ${s.name}`, template: `%s | ${s.name} admin` }, robots: { index: false, follow: false } };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GH" className={fonts}><body className="font-sans antialiased">{children}</body></html>;
}
