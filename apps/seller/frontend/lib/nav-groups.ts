/**
 * Sprint 15 phase 5 (C1): which groups of the seller menu are open. The choice is a small cookie, so the server draws the sidebar the same way the browser will:
 * nothing opens or closes after the page has loaded. Pure: no I/O.
 */
export const NAV_COOKIE = "mz-nav";

/** The groups that can be opened and closed, in menu order. "home" is a single link and has no heading. */
export const NAV_GROUP_IDS = ["sell", "catalogue", "online-store", "grow", "money", "settings"] as const;
export type NavGroupId = (typeof NAV_GROUP_IDS)[number];

/** What a seller who never chose sees: the two groups used every day. The group of the current page is open as well. */
export const DEFAULT_OPEN_GROUPS: readonly NavGroupId[] = ["sell", "catalogue"];

/** Written when every group is closed (an empty cookie would look like no choice at all). */
const NONE = "none";

const isGroup = (value: string): value is NavGroupId => (NAV_GROUP_IDS as readonly string[]).includes(value);

/** The open groups from the cookie. No cookie, or nothing in it that we know, is the default. */
export function parseOpenGroups(value: string | null | undefined): NavGroupId[] {
  if (value === NONE) return [];
  const known = (value ?? "").split(".").filter(isGroup);
  return known.length === 0 ? [...DEFAULT_OPEN_GROUPS] : NAV_GROUP_IDS.filter((id) => known.includes(id));
}

export function serializeOpenGroups(open: readonly NavGroupId[]): string {
  const known = NAV_GROUP_IDS.filter((id) => open.includes(id));
  return known.length === 0 ? NONE : known.join(".");
}

/** The cookie text the browser writes: a year, this site only. */
export function openGroupsCookie(open: readonly NavGroupId[]): string {
  return `${NAV_COOKIE}=${serializeOpenGroups(open)}; path=/; max-age=31536000; samesite=lax`;
}

export function withGroup(open: readonly NavGroupId[], id: NavGroupId, wanted: boolean): NavGroupId[] {
  return NAV_GROUP_IDS.filter((each) => (each === id ? wanted : open.includes(each)));
}
