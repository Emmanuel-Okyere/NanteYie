import type { Spot } from "./places";

/** Every heading and paragraph an owner can rewrite in Admin. Empty means the standard words below. */
export const WORDS = {
  heroTitle: "Opening title", heroLine: "Line under the title", heroText: "Opening paragraph",
  mapTitle: "Map title", mapText: "Map paragraph",
  clothTitle: "Adinkra title", clothText: "Adinkra paragraph",
  stepsTitle: "Steps title", step1Title: "Step 1", step1Text: "Step 1 details", step2Title: "Step 2", step2Text: "Step 2 details", step3Title: "Step 3", step3Text: "Step 3 details",
  faqTitle: "Questions title", closing: "Closing line",
} as const;
export type WordKey = keyof typeof WORDS;
export const SECTIONS = { procession: "Funeral procession", cloth: "Adinkra meanings", steps: "The three steps", faq: "Questions families ask" } as const;
export type SectionKey = keyof typeof SECTIONS;
export type Content = { words?: Partial<Record<WordKey, string>>; faqs?: [question: string, answer: string][]; off?: SectionKey[]; start?: { from: Spot; to: Spot }; time?: string };

export function standard({ one, online }: { one: boolean; online: boolean }): { words: Record<WordKey, string>; faqs: [string, string][] } {
  return {
    words: {
      heroTitle: "Nante yie.", heroLine: "Walk well, until we meet again.",
      heroText: `We carry your loved one home with dignity, anywhere in Ghana. ${one ? "Choose the day, see the full price and hold the date." : "Choose a hearse, see the price and hold the date."}`,
      mapTitle: "Where is home?",
      mapText: one ? "Set the journey and the day. We tell you at once if our hearse is free, and the price for the whole trip." : "Set the journey and see what each hearse costs for the whole trip.",
      clothTitle: "Even the cloth says goodbye", clothText: "Families have long worn adinkra to see someone off. Each stamp carries a thought, and we keep them close to our work.",
      stepsTitle: "Three steps, then rest",
      step1Title: one ? "Choose the date" : "Choose the hearse",
      step1Text: one ? "Tell us the places and the day. You see at once if our hearse is free and what the whole trip costs." : "Tell us the places and the date. You see which hearses are free and what the whole trip costs.",
      step2Title: "Hold the date",
      step2Text: online ? "Pay a {deposit} deposit by mobile money or card. The hearse is then yours for that day." : "Send your booking. We call you to confirm it and agree how you would like to pay.",
      step3Title: "We come for them", step3Text: "Your driver's name and number appear on your booking page. Pay the balance any time before the service.",
      faqTitle: "Questions families ask", closing: "When you are ready, we are here.",
    },
    faqs: [
      ["How is the price worked out?", `${one ? "Our" : "Each"} hearse has a price per day that includes a set distance. Longer journeys add a price for each extra kilometre by road. You see the full amount before you book.`],
      ["Can the hearse travel outside the region?", "Yes. Choose the final place when you book and the distance is added for you. For an overnight journey, choose two days or more."],
      ["What documents will you need?", "Please have the burial permit ready. You can send a photo or PDF of it privately from your booking page."],
      ["What if the funeral date changes?", "Call us as soon as you know. If the hearse is free on the new date, we move your booking."],
    ],
  };
}

/** The owner's words where there are any. "{deposit}" becomes the current deposit, such as 30%. */
export function siteContent(raw: unknown, about: { one: boolean; online: boolean; depositPct: number }) {
  const mine = (raw ?? {}) as Content, std = standard(about);
  const fill = (t: string) => t.replaceAll("{deposit}", `${about.depositPct}%`);
  const words = Object.fromEntries(Object.entries(std.words).map(([k, v]) => [k, fill(mine.words?.[k as WordKey] || v)])) as Record<WordKey, string>;
  const faqs = (mine.faqs ?? std.faqs).map(([q, a]) => [fill(q), fill(a)] as [string, string]);
  return { words, faqs, shown: (k: SectionKey) => !mine.off?.includes(k) };
}
