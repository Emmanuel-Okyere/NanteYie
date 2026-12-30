import { Instrument_Sans, Rufina } from "next/font/google";

const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });
const head = Rufina({ subsets: ["latin"], weight: ["700"], variable: "--font-head" });
export const fonts = `${body.variable} ${head.variable}`;
