/*
 * Our own placeholder pictures for demos and the Theme Lab: flat drawings of goods on a warm backdrop, as SVG data URIs. No photo, no file, no network.
 * A trailing number in the label picks the view: 1 front, 2 folded or turned, 3 and up a close detail.
 */

export type DemoPictureRatio = "portrait" | "square" | "wide";

const SIZE: Record<DemoPictureRatio, readonly [number, number]> = { portrait: [800, 1000], square: [800, 800], wide: [1600, 900] };
const BACKDROPS = ["#ebe8e2", "#e6e4df", "#f1eee9", "#e4e1da"];

type Kind = "suit" | "shawl" | "shoe" | "vessel" | "box";

function kindOf(label: string): Kind {
  const text = label.toLowerCase();
  if (/shawl|dupatta|stole|throw|cushion/.test(text)) return "shawl";
  if (/khussa|chappal|shoe|kolhapuri/.test(text)) return "shoe";
  if (/vase|karahi|tray|coaster|pottery/.test(text)) return "vessel";
  if (/rice|salt|ghee|chai|dates|mango|keychain/.test(text)) return "box";
  return "suit";
}

const shapes: Record<Kind, (fill: string) => string> = {
  suit: (fill) =>
    `<path d="M330 190 L250 215 L165 480 L232 505 L285 350 L262 800 L538 800 L515 350 L568 505 L635 480 L550 215 L470 190 Q400 250 330 190 Z" fill="${fill}"/>` +
    '<path d="M400 232 L400 470" stroke="#000" stroke-opacity="0.18" stroke-width="5"/><circle cx="400" cy="280" r="7" fill="#fff" fill-opacity="0.65"/><circle cx="400" cy="340" r="7" fill="#fff" fill-opacity="0.65"/><circle cx="400" cy="400" r="7" fill="#fff" fill-opacity="0.65"/>' +
    '<path d="M268 735 L532 735" stroke="#fff" stroke-opacity="0.45" stroke-width="14" stroke-dasharray="6 16"/>',
  shawl: (fill) =>
    `<path d="M175 250 Q400 195 625 250 L420 745 Q400 785 380 745 Z" fill="${fill}"/>` +
    '<path d="M200 285 Q400 232 600 285" stroke="#fff" stroke-opacity="0.55" stroke-width="16" stroke-dasharray="10 10" fill="none"/>' +
    '<path d="M205 315 L385 750 M595 315 L415 750" stroke="#000" stroke-opacity="0.25" stroke-width="22" stroke-dasharray="3 14"/>',
  shoe: (fill) =>
    `<path d="M150 600 Q165 470 300 480 Q390 560 480 550 Q600 520 665 440 Q705 560 610 625 Q420 690 210 660 Q150 650 150 600 Z" fill="${fill}"/>` +
    '<path d="M168 645 Q420 700 628 622" stroke="#000" stroke-opacity="0.28" stroke-width="20" fill="none"/><path d="M200 555 Q320 530 400 590 Q500 595 600 535" stroke="#fff" stroke-opacity="0.55" stroke-width="8" stroke-dasharray="4 12" fill="none"/>',
  vessel: (fill) =>
    `<path d="M345 270 L455 270 L440 350 Q580 440 560 590 Q540 750 400 760 Q260 750 240 590 Q220 440 360 350 Z" fill="${fill}"/>` +
    '<ellipse cx="400" cy="270" rx="68" ry="16" fill="#000" fill-opacity="0.22"/><path d="M262 540 Q400 590 538 540" stroke="#fff" stroke-opacity="0.6" stroke-width="22" stroke-dasharray="14 14" fill="none"/>',
  box: (fill) =>
    `<rect x="255" y="330" width="290" height="420" rx="26" fill="${fill}"/><rect x="290" y="295" width="220" height="48" rx="12" fill="#000" fill-opacity="0.28"/>` +
    '<rect x="290" y="450" width="220" height="150" rx="10" fill="#fff" fill-opacity="0.78"/><path d="M320 500 H480 M320 540 H440" stroke="#000" stroke-opacity="0.3" stroke-width="12"/>',
};

const shadow = '<ellipse cx="400" cy="815" rx="230" ry="26" fill="#000" fill-opacity="0.07"/>';

function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

const uri = (svg: string): string => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

/** `fill` overrides the colour the hue would give (a colour option's own picture). It must be a colour this code or a fixture wrote, never a shopper's text. */
export function demoPicture(label: string, hue: number, ratio: DemoPictureRatio = "portrait", fill?: string): string {
  const [width, height] = SIZE[ratio];
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const colour = fill ?? `hsl(${h},34%,42%)`;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

  if (ratio === "wide") {
    const figures = [-1, 0, 1, 2]
      .map((n) => {
        const x = 330 + n * 330;
        return `<g transform="translate(${x},40) scale(0.98)">${shapes[n % 2 === 0 ? "suit" : "shawl"](`hsl(${(h + n * 55 + 360) % 360},32%,${34 + ((n + 1) % 3) * 9}%)`)}${shadow}</g>`;
      })
      .join("");
    return uri(open + `<rect width="1600" height="900" fill="hsl(${h},18%,72%)"/><rect y="700" width="1600" height="200" fill="#000" fill-opacity="0.12"/><path d="M0 195 H1600" stroke="#000" stroke-opacity="0.3" stroke-width="8"/>${figures}</svg>`);
  }

  const view = Number(/(\d+)\s*$/.exec(label)?.[1] ?? 1);
  const base = label.replace(/\s*\d+\s*$/, "");
  const kind = kindOf(base);
  const backdrop = BACKDROPS[hash(base) % BACKDROPS.length];
  const art =
    view <= 1
      ? shadow + shapes[kind](colour)
      : view === 2
        ? shadow + `<g transform="translate(400,500) rotate(-7) scale(0.86) translate(-400,-500)">${shapes[kind](colour)}</g>`
        : `<g transform="translate(400,500) scale(${2 + (view % 3) * 0.5}) translate(${-400 + (view % 2) * 40},${-420 - (view % 4) * 50})">${shapes[kind](colour)}</g>`;
  const box = ratio === "square" ? "0 100 800 800" : "0 0 800 1000";
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box}"><rect x="-100" y="-100" width="1000" height="1200" fill="${backdrop}"/>${art}</svg>`);
}
