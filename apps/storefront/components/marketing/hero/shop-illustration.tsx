/**
 * Sprint 15 phase 4: the drawing of the first screen while the owner has uploaded no picture. A shopfront with its awning, the shop on a phone, two parcels and a
 * note of cash: what Markazify is for, in shapes. It has no words, numbers, names or orders, so it claims nothing and shows no screen that does not exist. Every
 * colour is a token of the active theme.
 */
const STRIPES = [0, 1, 2, 3, 4, 5, 6, 7];

export function ShopIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 420" aria-hidden="true" focusable="false" data-testid="hero-drawing" className={className} strokeWidth="2.5" strokeLinejoin="round">
      {/* Ground */}
      <path d="M12 396 H508" className="fill-none stroke-foreground" strokeLinecap="round" />

      {/* The shop */}
      <rect x="52" y="96" width="316" height="300" rx="6" className="fill-card stroke-foreground" />
      <rect x="38" y="44" width="344" height="28" rx="6" className="fill-primary stroke-foreground" />
      {STRIPES.map((i) => (
        <path key={i} d={`M${38 + i * 43} 72 h43 v38 a21.5 21.5 0 0 1 -43 0 Z`} className={(i % 2 === 0 ? "fill-primary" : "fill-card") + " stroke-foreground"} />
      ))}

      {/* The shop on a phone */}
      <rect x="82" y="170" width="132" height="226" rx="20" className="fill-background stroke-foreground" />
      <rect x="127" y="183" width="42" height="7" rx="3.5" className="fill-foreground" />
      {[0, 1].map((row) =>
        [0, 1].map((col) => (
          <g key={`${row}-${col}`}>
            <rect x={95 + col * 56} y={204 + row * 70} width="50" height="46" rx="7" className="fill-muted" />
            <rect x={95 + col * 56} y={256 + row * 70} width="34" height="6" rx="3" className="fill-border-strong" />
          </g>
        )),
      )}
      <rect x="95" y="352" width="106" height="28" rx="14" className="fill-primary stroke-foreground" />

      {/* A shelf */}
      <path d="M236 214 H348" className="fill-none stroke-foreground" strokeLinecap="round" />
      <rect x="244" y="178" width="30" height="36" rx="4" className="fill-muted stroke-foreground" />
      <rect x="282" y="162" width="22" height="52" rx="11" className="fill-primary stroke-foreground" />
      <rect x="312" y="188" width="28" height="26" rx="4" className="fill-background stroke-foreground" />

      {/* Cash */}
      <g className="mk-bob">
      <g transform="rotate(-9 436 190)">
        <rect x="382" y="158" width="108" height="64" rx="9" className="fill-card stroke-foreground" />
        <circle cx="436" cy="190" r="16" className="fill-primary stroke-foreground" />
        <circle cx="398" cy="190" r="4" className="fill-foreground" />
        <circle cx="474" cy="190" r="4" className="fill-foreground" />
      </g>
      </g>

      {/* Parcels */}
      <rect x="300" y="298" width="148" height="98" rx="6" className="fill-muted stroke-foreground" />
      <rect x="362" y="298" width="24" height="98" className="fill-primary stroke-foreground" />
      <g className="mk-bob mk-bob-late">
        <rect x="338" y="232" width="92" height="66" rx="6" className="fill-card stroke-foreground" />
        <rect x="375" y="232" width="18" height="66" className="fill-primary stroke-foreground" />
      </g>
    </svg>
  );
}
