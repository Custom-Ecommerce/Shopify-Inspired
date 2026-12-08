/**
 * Sprint 15 phase 5, part B: the one set of motion values of the platform UI (marketing site, seller portal, admin console). Seller stores keep their own.
 * themes/motion.css carries the same numbers as CSS; test/motion.test.ts keeps the two in step.
 *
 * Who decides: the viewer's own choice (cookie `mz-motion`, "reduced" or "full"), else the device setting (prefers-reduced-motion). "Follow system" is simply no
 * cookie. <html data-motion> is written only when there is a choice.
 */
export const MOTION_COOKIE = 'mz-motion';
export const MOTION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const MOTION_CHOICES = ['reduced', 'full'] as const;
export type MotionChoice = (typeof MOTION_CHOICES)[number];

export const MOTION_TOKENS = {
  duration: { fast: 120, base: 200, slow: 320 },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    exit: 'cubic-bezier(0.3, 0, 1, 1)',
  },
  distance: { sm: 4, md: 8, lg: 16 },
} as const;

export function isMotionChoice(value: unknown): value is MotionChoice {
  return typeof value === 'string' && (MOTION_CHOICES as readonly string[]).includes(value);
}

/** The cookie's value, or null for anything that is not exactly one of the two. */
export function parseMotionCookie(value: string | null | undefined): MotionChoice | null {
  return isMotionChoice(value) ? value : null;
}

export function motionCookieAssignment(choice: MotionChoice, secure = false): string {
  return `${MOTION_COOKIE}=${choice}; Path=/; Max-Age=${MOTION_COOKIE_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function motionCookieRemoval(secure = false): string {
  return `${MOTION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/** What the page does: the viewer's choice first, else what the device asks for. */
export function resolveMotion({ cookie, systemReduced = false }: { cookie?: string | null; systemReduced?: boolean }): 'reduced' | 'full' {
  return parseMotionCookie(cookie) ?? (systemReduced ? 'reduced' : 'full');
}
