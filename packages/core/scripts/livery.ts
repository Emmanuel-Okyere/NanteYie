/** Writes the van's green livery as a page, each piece laid on the bodywork in perspective. Used once to make apps/web/public/img/livery.webp. */
import { writeFileSync } from "node:fs";
import { STAMPS, type StampName } from "../src/lib/adinkra";

type P = [number, number];
const G = "#07945a";
/** The 3D matrix that lays a w × h rectangle on four corners: top left, top right, bottom right, bottom left */
function onto(w: number, h: number, [a, b, c, d]: [P, P, P, P]) {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1];
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1];
  return `position:absolute;left:0;top:0;transform-origin:0 0;transform:matrix3d(${m.join(",")})`;
}
const sheet = (w: number, h: number, q: [P, P, P, P], art: string) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="${onto(w, h, q)}">${art}</svg>`;
const at = (pts: P[], x: number) => { const i = Math.max(1, pts.findIndex((p) => p[0] >= x)), [a, b] = [pts[i - 1]!, pts[i]!]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const line = (p: P[]) => p.map((q) => q.join(" ")).join("L");

// The sash hangs from the crease in the bodywork and runs out to a point at the headlamp
const top: P[] = [[0, 289], [165, 300], [375, 320], [660, 357], [800, 385], [930, 413], [1030, 437]];
const low: P[] = [[0, 331], [165, 340], [375, 365], [660, 410], [790, 432], [930, 436], [1030, 438]];
const pin: P[] = [[0, 340], [165, 349], [375, 375], [660, 421], [712, 431]];
let stamps = "", n = 0;
const names: StampName[] = ["ladder", "star", "road", "keep", "heart", "chief"];
for (let x = 14; x < 850;) {
  const f = x / 1000, squash = 0.46 + f * 0.42, h = (at(low, x) - at(top, x)) * 0.62, w = h * squash, y = (at(low, x) + at(top, x)) / 2, lean = (Math.atan2(at(top, x + 10) - at(top, x), 10) * 180) / Math.PI;
  if (h < 14) break;
  stamps += `<g transform="translate(${x} ${y - h / 2}) skewY(${lean}) scale(${w / 100} ${h / 100})" color="#fff">${STAMPS[names[n++ % 6]!].art}</g>`;
  x += w * 1.75;
}
const cross = (x: number, y: number, s: number) => `<path d="M${x + s * 0.34} ${y}h${s * 0.32}v${s * 0.34}h${s * 0.34}v${s * 0.32}h${-s * 0.34}v${s * 0.34}h${-s * 0.32}v${-s * 0.34}h${-s * 0.34}v${-s * 0.32}h${s * 0.34}Z" fill="${G}"/>`;
const page = (body: string) => `<!doctype html><style>@font-face{font-family:R;src:url(rufina.woff2)}body{margin:0;width:1500px;height:845px;overflow:hidden;position:relative}svg{overflow:visible}</style>${body}`;
writeFileSync(`${process.argv[2]}/paint.html`, page(
  `<svg width="1500" height="845" style="position:absolute"><path d="M${line(top)}L${line([...low].reverse())}Z" fill="${G}"/><path d="M${line(pin)}" fill="none" stroke="${G}" stroke-width="4"/>${stamps}
   <path d="M1262 372Q1300 382 1331 396Q1396 384 1450 364L1456 377Q1398 400 1329 412Q1300 396 1262 386Z" fill="${G}"/></svg>` +
  sheet(1960, 400, [[190, 366], [652, 436], [652, 584], [190, 465]], `${cross(10, 52, 285)}<text x="350" y="262" font-family="R" font-size="330" textLength="1590" lengthAdjust="spacingAndGlyphs" fill="${G}">Nante Yie</text><text x="358" y="372" font-family="R" font-size="92" textLength="1575" fill="${G}">HEARSE SERVICES</text>`) +
  sheet(500, 500, [[905, 250], [1135, 237], [1440, 362], [1262, 380]], cross(105, 100, 300)),
));
writeFileSync(`${process.argv[2]}/glass.html`, page(
  sheet(640, 420, [[214, 106], [398, 70], [377, 254], [191, 250]], `<g font-family="R" fill="#fff" text-anchor="middle"><text x="320" y="180" font-size="150" textLength="560" lengthAdjust="spacingAndGlyphs">Walk well</text><text x="320" y="285" font-size="62">until we meet again</text></g>`) +
  sheet(300, 420, [[62, 146], [200, 110], [180, 250], [38, 250]], `<g transform="translate(50 95) scale(2.1)" color="#fff">${STAMPS.ladder.art}</g>`),
));
