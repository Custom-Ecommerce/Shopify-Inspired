/*
 * S11-A2: the Stiletto theme's own wordmark, drawn as shapes (no font, no picture file) on a 40-unit cap height. Thin even strokes, a true circle for the O,
 * and one idea: the I is a stiletto heel. It takes the text colour around it, so it follows the header (clear or solid), the footer and the menu.
 */
export function StilettoWordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 40" role="img" aria-label="Stiletto" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth={4}>
      {/* S */}
      <path d="M16.9 6.5A8 9 0 0 0 10 2A8 9 0 0 0 10 20A8 9 0 0 1 10 38A8 9 0 0 1 3.1 33.5" />
      {/* T */}
      <path d="M26 2H46M36 2V40" />
      {/* I: the heel */}
      <path d="M51 0H61C58.8 7 57.8 18 57.6 36V40H54.4V36C54.2 18 53.2 7 51 0Z" fill="currentColor" stroke="none" />
      {/* L */}
      <path d="M69 0V38H83" />
      {/* E */}
      <path d="M91 0V40M91 2H106M91 20H103M91 38H106" />
      {/* T T */}
      <path d="M111 2H131M121 2V40M135 2H155M145 2V40" />
      {/* O */}
      <circle cx="180" cy="20" r="18" />
    </svg>
  );
}
