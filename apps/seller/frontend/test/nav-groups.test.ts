import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { DEFAULT_OPEN_GROUPS, NAV_GROUP_IDS, openGroupsCookie, parseOpenGroups, serializeOpenGroups, withGroup } from "../lib/nav-groups";
import { MENU_ROLES } from "../lib/role-menu";

// Sprint 15 phase 5 (C1): the regrouped seller menu, and the cookie that remembers which groups are open.

const sidebar = readFileSync(join(process.cwd(), "components", "dashboard", "DashboardSidebar.tsx"), "utf8").replace(/\r\n/g, "\n");
const menu = sidebar.slice(sidebar.indexOf("export const NAV_GROUPS"), sidebar.indexOf("] as const;"));
const groups = menu
  .split(/\n {4}id: "/)
  .slice(1)
  .map((chunk) => ({ id: chunk.slice(0, chunk.indexOf('"')), hrefs: [...chunk.matchAll(/\{ href: "([^"]+)"/g)].map((m) => m[1]!) }));

test("no cookie, or one with nothing known in it, opens the two everyday groups", () => {
  for (const value of [undefined, null, "", "bogus", "a.b"]) assert.deepEqual(parseOpenGroups(value), [...DEFAULT_OPEN_GROUPS], String(value));
});

test("the choice survives the cookie, in menu order, and closing everything is remembered too", () => {
  assert.deepEqual(parseOpenGroups("money.sell.bogus"), ["sell", "money"]);
  assert.equal(serializeOpenGroups(["money", "sell"]), "sell.money");
  assert.equal(serializeOpenGroups([]), "none");
  assert.deepEqual(parseOpenGroups("none"), []);
  assert.equal(openGroupsCookie(["grow"]), "mz-nav=grow; path=/; max-age=31536000; samesite=lax");
});

test("opening and closing one group leaves the others", () => {
  assert.deepEqual(withGroup(["sell"], "money", true), ["sell", "money"]);
  assert.deepEqual(withGroup(["sell", "money"], "sell", false), ["money"]);
  assert.deepEqual(withGroup(["sell"], "sell", true), ["sell"]);
});

test("the menu has Home and the six groups in order, and every page is in exactly one of them", () => {
  assert.deepEqual(groups.map((g) => g.id), ["home", ...NAV_GROUP_IDS]);
  const all = groups.flatMap((g) => g.hrefs);
  assert.deepEqual([...all].sort(), Object.keys(MENU_ROLES).sort());
  assert.equal(new Set(all).size, all.length, "no link twice");
});

test("the groups hold what the seller is doing", () => {
  const by = Object.fromEntries(groups.map((g) => [g.id, g.hrefs]));
  assert.deepEqual(by.home, ["/"]);
  assert.deepEqual(by.sell, ["/orders", "/pos", "/returns", "/inbox", "/abandoned-carts", "/blocklist"]);
  assert.deepEqual(by.catalogue, ["/products", "/categories", "/inventory", "/media"]);
  assert.deepEqual(by["online-store"], ["/online-store", "/pages", "/blog", "/domain"]);
  assert.deepEqual(by.grow, ["/customers", "/discounts", "/reviews", "/analytics", "/referrals", "/broadcast"]);
  assert.deepEqual(by.money, ["/earnings", "/billing"]);
  assert.deepEqual(by.settings, ["/store", "/team", "/api-keys", "/account", "/support"]);
});

test("a heading is a button that says whether it is open, and the server draws the menu from the cookie", () => {
  assert.match(sidebar, /aria-expanded=\{open\}/);
  assert.match(sidebar, /aria-controls=\{`nav-group-\$\{id\}`\}/);
  assert.match(sidebar, /aria-current=\{active \? "page" : undefined\}/);
  const layout = readFileSync(join(process.cwd(), "app", "(dashboard)", "s", "[storeId]", "layout.tsx"), "utf8");
  assert.match(layout, /parseOpenGroups\(\(await cookies\(\)\)\.get\(NAV_COOKIE\)\?\.value\)/);
});
