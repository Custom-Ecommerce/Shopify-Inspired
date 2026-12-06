// Colour maths for the platform themes. Zero dependencies. Used by the build, the contrast guard and the tests.
// Understands the value forms that appear in themes/: oklch(), hsl(), #hex, var(--x), and color-mix(in oklab, A p%, B).

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

/** OKLab -> linear sRGB (unclipped). */
export function oklabToLinear([L, a, b]) {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Linear sRGB -> OKLab. */
export function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

export function oklchToOklab(L, C, H) {
  const h = (H * Math.PI) / 180;
  return [L, C * Math.cos(h), C * Math.sin(h)];
}

function hslToLinear(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map(toLinear);
}

function hexToLinear(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => toLinear(parseInt(full.slice(i, i + 2), 16) / 255));
}

/** Splits "a, b, c" at top-level commas. */
function splitTop(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}

/**
 * Resolves a token value to a colour: { lin: [r,g,b] (linear sRGB, clipped), lab: [L,a,b] } (OKLab of the UNCLIPPED colour for mixing).
 * `lookup(name)` returns the raw string of another token or undefined. Throws on anything it cannot read, so a typo is a failure and never a pass.
 */
export function resolveColor(value, lookup, depth = 0) {
  if (depth > 10) throw new Error('token reference loop at ' + value);
  const v = String(value).trim();
  let m = /^var\(\s*--([\w-]+)\s*\)$/.exec(v);
  if (m) {
    const next = lookup(m[1]);
    if (next === undefined) throw new Error('missing token --' + m[1]);
    return resolveColor(next, lookup, depth + 1);
  }
  m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.]+%?)?\s*\)$/.exec(v);
  if (m) {
    const L = m[2] === '%' ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
    const lab = oklchToOklab(L, parseFloat(m[3]), parseFloat(m[4]));
    return { lab, lin: oklabToLinear(lab).map(clamp01) };
  }
  m = /^hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*(?:\/\s*[\d.]+%?)?\s*\)$/.exec(v);
  if (m) {
    const lin = hslToLinear(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
    return { lab: linearToOklab(lin), lin };
  }
  m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(v);
  if (m) {
    const lin = hexToLinear(v);
    return { lab: linearToOklab(lin), lin };
  }
  m = /^color-mix\(\s*in\s+oklab\s*,(.*)\)$/.exec(v);
  if (m) {
    const parts = splitTop(m[1]);
    if (parts.length !== 2) throw new Error('color-mix needs two colours: ' + v);
    const read = (part) => {
      const pm = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(part);
      return { color: resolveColor(pm[1], lookup, depth + 1), pct: pm[2] === undefined ? undefined : parseFloat(pm[2]) };
    };
    const a = read(parts[0]);
    const b = read(parts[1]);
    let pa = a.pct;
    let pb = b.pct;
    if (pa === undefined && pb === undefined) pa = pb = 50;
    else if (pa === undefined) pa = 100 - pb;
    else if (pb === undefined) pb = 100 - pa;
    const total = pa + pb;
    const lab = [0, 1, 2].map((i) => (a.color.lab[i] * pa + b.color.lab[i] * pb) / total);
    return { lab, lin: oklabToLinear(lab).map(clamp01) };
  }
  throw new Error('cannot read colour value: ' + v);
}

export function luminance(lin) {
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** WCAG contrast ratio of two resolved colours. */
export function contrast(a, b) {
  const la = luminance(a.lin);
  const lb = luminance(b.lin);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Distance in OKLab (about 0.02 is just noticeable, 0.1 is clearly a different colour). */
export function deltaE(a, b) {
  return Math.hypot(a.lab[0] - b.lab[0], a.lab[1] - b.lab[1], a.lab[2] - b.lab[2]);
}

export function toHex(color) {
  return '#' + color.lin.map((c) => Math.round(clamp01(toGamma(c)) * 255).toString(16).padStart(2, '0')).join('');
}

/** Formats an oklch() string with 4 decimals, the way tweakcn prints it. */
export function oklch(L, C, H) {
  return `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${H.toFixed(4)})`;
}

/** Reads L, C, H of an oklch() string (for building the override values). */
export function readOklch(value) {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(String(value).trim());
  if (!m) throw new Error('not an oklch value: ' + value);
  return { L: parseFloat(m[1]), C: parseFloat(m[2]), H: parseFloat(m[3]) };
}
