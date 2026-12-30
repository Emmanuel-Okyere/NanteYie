/** Adinkra stamps, drawn in a 100 × 100 box with currentColor. scripts/stamps.ts prints the cloth pattern from these too. */
const ring = (x: number, y: number, r: number, w: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
const star = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8, r = i % 2 ? 27 : 47;
  return `${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`;
}).join("L");

export const STAMPS = {
  ladder: { name: "Owuo atwedee", means: "Death's ladder", line: "Everyone climbs it. No family grieves alone.", art: `<path d="M28 6V94M72 6V94M28 24H72M28 50H72M28 76H72" fill="none" stroke="currentColor" stroke-width="11"/>` },
  star: { name: "Nsoromma", means: "Child of the heavens", line: "The one we lost is watched over.", art: `<path d="M${star}Z" fill="currentColor"/><circle cx="50" cy="50" r="12" fill="var(--stamp-hole,#0000)"/>` },
  heart: { name: "Akoma", means: "The heart", line: "Patience, love and goodwill.", art: `<path d="M50 90C20 66 8 50 8 32A20 20 0 0 1 28 12C40 12 47 20 50 30C53 20 60 12 72 12A20 20 0 0 1 92 32C92 50 80 66 50 90Z" fill="currentColor"/>` },
  road: { name: "Nkyinkyim", means: "The winding road", line: "A life is a journey with many turns.", art: `<path d="M12 12H88V31H12V50H88V69H12V88H88" fill="none" stroke="currentColor" stroke-width="10"/>` },
  keep: { name: "Mate masie", means: "What I hear, I keep", line: "Their words stay with us.", art: [[29, 29], [71, 29], [29, 71], [71, 71]].map(([x, y]) => ring(x!, y!, 17, 9) + dot(x!, y!, 5)).join("") },
  chief: { name: "Adinkrahene", means: "Chief of the adinkra", line: "Greatness, honoured in full.", art: ring(50, 50, 43, 9) + ring(50, 50, 25, 9) + dot(50, 50, 9) },
} as const;
export type StampName = keyof typeof STAMPS;
