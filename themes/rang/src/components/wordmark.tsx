/*
 * S11-A2: the Rang theme's own wordmark, drawn as solid shapes (no font, no picture file): half circles, a circle and straight blocks. The idea is Rang's own
 * "dyed foot": each letter stands on one of the four block colours, in the theme's fixed order. The letters take the text colour around them. `foot={false}`
 * is for a ground that is itself one of the block colours (the footer), where a foot of the same dye would disappear.
 */
const FEET = [
  { x: 0, width: 30, fill: "var(--block-1)" },
  { x: 34, width: 30, fill: "var(--block-2)" },
  { x: 68, width: 30, fill: "var(--block-3)" },
  // Neel is nearly the dark mode's own ground, so it borrows some of the letter colour: still neel on a light header, still seen on a dark one.
  { x: 102, width: 32, fill: "color-mix(in oklab, var(--block-4) 65%, currentColor)" },
];

export function Wordmark({ className, foot = true }: { className?: string; foot?: boolean }) {
  return (
    <svg viewBox={foot ? "0 0 134 40" : "0 0 134 32"} role="img" aria-label="Rang" focusable="false" className={className} fill="currentColor">
      {/* R */}
      <path fillRule="evenodd" d="M0 0H19A11 11 0 0 1 24 20.8L30 32H19L13.5 22H10V32H0ZM10 8V14.5H18.5A3.25 3.25 0 0 0 18.5 8Z" />
      {/* A: an arch */}
      <path fillRule="evenodd" d="M34 32V15A15 15 0 0 1 64 15V32H54V24H44V32ZM44 17H54V15A5 5 0 0 0 44 15Z" />
      {/* N */}
      <path d="M68 0H78L88 17V0H98V32H88L78 15V32H68Z" />
      {/* G: a circle with a bar */}
      <path d="M118 13H134V16A16 16 0 1 1 130.26 5.72L123.36 11.5A7 7 0 1 0 122.9 21H118Z" />
      {foot ? FEET.map((block) => <rect key={block.fill} x={block.x} y={35} width={block.width} height={5} style={{ fill: block.fill }} />) : null}
    </svg>
  );
}
