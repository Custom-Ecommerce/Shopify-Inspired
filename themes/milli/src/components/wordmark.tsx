/*
 * S11-A2: the Milli theme's own wordmark, drawn as shapes (no font, no picture file) on a 40-unit cap height. One even stroke and quiet spacing; the idea is
 * the M made of two round arches, with the same quarter curve turning the foot of each L. It takes the text colour around it (light, dark and accents).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 127 40" role="img" aria-label="Milli" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth={5}>
      {/* M: two arches */}
      <path d="M2.5 40V10.25A7.75 7.75 0 0 1 18 10.25V40M18 10.25A7.75 7.75 0 0 1 33.5 10.25V40" />
      {/* I */}
      <path d="M49.5 0V40" />
      {/* L L */}
      <path d="M65.5 0V29.5A8 8 0 0 0 73.5 37.5H83M94.5 0V29.5A8 8 0 0 0 102.5 37.5H112" />
      {/* I */}
      <path d="M124.5 0V40" />
    </svg>
  );
}
