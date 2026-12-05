/*
 * The Noor theme's own wordmark, drawn as shapes (no font, no picture file). The idea is Noor's headline type: a Didone's thick uprights and hair-thin
 * joins, drawn geometrically, with two round letters like two lamps. The letters take the text colour around them. Used only by the theme's demo.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 148 32" role="img" aria-label="Noor" focusable="false" className={className} fill="currentColor">
      {/* N: hair stems, one heavy diagonal, hair serifs */}
      <path d="M0 0H8L24 24V0H25.5V32H23L3.5 3V32H2V1.2H0Z" />
      <path d="M0 30.8H6V32H0ZM20 0H30V1.2H20Z" />
      {/* O: heavy sides, hair top and bottom */}
      <path fillRule="evenodd" d="M51 0A16 16 0 1 1 51 32A16 16 0 1 1 51 0ZM51 1.2C45.8 1.2 41.4 7.8 41.4 16S45.8 30.8 51 30.8S60.6 24.2 60.6 16S56.2 1.2 51 1.2Z" />
      {/* O */}
      <path fillRule="evenodd" d="M89 0A16 16 0 1 1 89 32A16 16 0 1 1 89 0ZM89 1.2C83.8 1.2 79.4 7.8 79.4 16S83.8 30.8 89 30.8S98.6 24.2 98.6 16S94.2 1.2 89 1.2Z" />
      {/* R: heavy stem, hair bowl, heavy leg */}
      <path d="M112 0H119V32H112Z" />
      <path d="M109 0H128C137 0 141 3.8 141 8.8S137 17.6 128 17.6H119V16.4H126.5C131.8 16.4 133.5 13 133.5 8.8S131.8 1.2 126.5 1.2H109Z" />
      <path d="M124 17H132L146 30.8H148V32H138.5Z" />
      <path d="M109 30.8H122V32H109Z" />
    </svg>
  );
}
