/** Prints public/img/cloth.svg: strips of stamped boxes, ruled with a comb, as adinkra cloth is. Run: npx tsx packages/core/scripts/stamps.ts */
import { writeFileSync } from "node:fs";
import { STAMPS, type StampName } from "../src/lib/adinkra";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // the same cloth every time
const W = 240, H = 200, order: StampName[] = ["ladder", "chief", "road", "star", "keep", "heart"];
let out = "";
order.forEach((s, i) => {
  const x0 = (i % 3) * W, y0 = Math.floor(i / 3) * H;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    // stamped by hand: never quite straight, never quite the same ink
    const k = 0.34, x = x0 + 22 + c * 51 + rnd() * 2, y = y0 + 22 + r * 55 + rnd() * 2;
    out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k}) rotate(${((rnd() - 0.5) * 7).toFixed(1)} 50 50)" opacity="${(0.62 + rnd() * 0.38).toFixed(2)}">${STAMPS[s].art}</g>`;
  }
  for (const d of [0, 4, 8, 12]) out += `<path d="M${x0 + 1.5} ${y0 + d + 1}H${x0 + W}M${x0 + d + 1} ${y0 + 1.5}V${y0 + H}" stroke="currentColor" stroke-width="1.3" opacity=".6"/>`;
});
for (const app of ["web", "admin"]) writeFileSync(new URL(`../../../apps/${app}/public/img/cloth.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * 3} ${H * 2}" width="${W * 3}" height="${H * 2}" color="#000">${out}</svg>`);
