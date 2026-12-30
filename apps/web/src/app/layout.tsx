import type { Metadata, Viewport } from "next";
import { fonts } from "@hearse/core/lib/fonts";
import { getSettings } from "@hearse/core/lib/settings";
import { ScrollMotion } from "@/components/ScrollMotion";
import "./globals.css";

// everything shows live prices and availability
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#140f18" };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: `${s.name} | ${s.tagline}`, template: `%s | ${s.name}` }, description: `${s.tagline}. See the full price and book your date online.` };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en-GH" className={fonts}>
      <body className="font-sans antialiased">{children}<ScrollMotion /></body>
    </html>
  );
}
