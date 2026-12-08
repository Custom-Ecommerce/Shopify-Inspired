"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import { PreviewStoreButton } from "@/components/dashboard/PreviewStoreButton";
import { SidebarScrollArea } from "@/components/dashboard/SidebarScrollArea";
import { UserMenu } from "@/components/dashboard/UserMenu";
import { StoreSwitcher } from "@/components/dashboard/StoreSwitcher";
import { BrandMark } from "@/components/shared/BrandMark";
import { Button } from "@/components/ui/button";
import { useDashboard, useStoreHref } from "@/lib/dashboard-context";
import { storeBasePath } from "@/lib/store-routes";
import { storeUrl } from "@/lib/store-url";
import { roleSeesMenu } from "@/lib/role-menu";
import { roleCan } from "@/lib/role-access";
import { openGroupsCookie, withGroup, type NavGroupId } from "@/lib/nav-groups";
import { cn } from "@/lib/utils";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { fetchUnreadCount, unreadBadge } from "@/lib/support";
import {
  ChevronDown,
  LayoutDashboard,
  Package,
  Palette,
  FolderTree,
  ShoppingCart,
  Archive,
  Star,
  RotateCcw,
  Tag,
  Users,
  Megaphone,
  BookOpen,
  Images,
  FileText,
  BarChart,
  DollarSign,
  CreditCard,
  Settings,
  Globe,
  ExternalLink, UserCog,
  Contact,
  Ban,
  ShoppingBasket,
  MessageSquare,
  LifeBuoy,
  KeyRound,
  UsersRound,
  Store,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Single source of truth for navigation.
 * Sprint 15 phase 5 (C1): the same links as before, regrouped by what the seller is doing. No route was renamed or moved. "home" is one link without a
 * heading; every other group has a heading that opens and closes it (lib/nav-groups.ts remembers which are open).
 *
 * `href`s are STORE-RELATIVE (e.g. "/orders"); they are resolved to
 * `/s/<storeId>/orders` with the store-aware `href()` helper at render time.
 */
export const NAV_GROUPS = [
  {
    id: "home",
    label: "Home",
    links: [
      { href: "/", label: "Home", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    id: "sell",
    label: "Sell",
    links: [
      { href: "/orders", label: "Orders", icon: ShoppingCart },
      { href: "/pos", label: "POS", icon: Store },
      { href: "/returns", label: "Returns", icon: RotateCcw },
      // Sprint 7 (S7-B4): messages shoppers sent through the store's contact form, with the unread count.
      { href: "/inbox", label: "Inbox", icon: MessageSquare },
      // Sprint 5 EP-28: carts shoppers left behind, with a WhatsApp link for each.
      { href: "/abandoned-carts", label: "Abandoned carts", icon: ShoppingBasket },
      // Sprint 5 EP-11.US02: the phones and emails the store refuses orders from.
      { href: "/blocklist", label: "Blocklist", icon: Ban },
    ],
  },
  {
    id: "catalogue",
    label: "Catalogue",
    links: [
      { href: "/products", label: "Products", icon: Package },
      { href: "/categories", label: "Categories", icon: FolderTree },
      { href: "/inventory", label: "Inventory", icon: Archive },
      // Sprint 7 (S7-B2): the store's pictures and videos, with where each is used.
      { href: "/media", label: "Media", icon: Images },
    ],
  },
  {
    id: "online-store",
    label: "Online store",
    links: [
      // S11-B9b: the storefront's theme, look and words.
      { href: "/online-store", label: "Online store", icon: Palette },
      // Sprint 7 (S7-B3): the static pages (about, contact, shipping, returns, privacy) and their footer links.
      { href: "/pages", label: "Pages", icon: FileText },
      { href: "/blog", label: "Blog & Lookbook", icon: BookOpen },
      { href: "/domain", label: "Domain", icon: Globe },
    ],
  },
  {
    id: "grow",
    label: "Grow",
    links: [
      // Sprint 5 EP-10.US02: the customers who ordered, with private notes.
      { href: "/customers", label: "Customers", icon: Contact },
      { href: "/discounts", label: "Discounts", icon: Tag },
      { href: "/reviews", label: "Reviews", icon: Star },
      { href: "/analytics", label: "Analytics", icon: BarChart },
      { href: "/referrals", label: "Referrals", icon: Users },
      { href: "/broadcast", label: "Broadcast", icon: Megaphone },
    ],
  },
  {
    id: "money",
    label: "Money",
    links: [
      { href: "/earnings", label: "Earnings", icon: DollarSign },
      { href: "/billing", label: "Billing & Payments", icon: CreditCard },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    links: [
      { href: "/store", label: "Store Settings", icon: Settings },
      // Sprint 8 (S8-B4): the store's staff and its API keys. Owner only (the menu hides them from every other role).
      { href: "/team", label: "Team", icon: UsersRound },
      { href: "/api-keys", label: "API keys", icon: KeyRound },
      // Sprint 4 EP-08.US04.T02: the seller's own account (profile, password, email, devices).
      { href: "/account", label: "Account", icon: UserCog },
      // Sprint 7 (S7-B4): the seller's tickets to the Markazify team.
      { href: "/support", label: "Support", icon: LifeBuoy },
    ],
  },
] as const;

export function DashboardSidebar({ initialOpenGroups }: { initialOpenGroups: readonly NavGroupId[] }) {
  const { user, storeId, activeStore } = useDashboard();
  const href = useStoreHref();
  const pathname = usePathname();
  const basePath = storeBasePath(storeId);
  const storeFetch = useStoreFetch();
  const [unread, setUnread] = useState<number | null>(null);
  // Which groups are open: the seller's choice (a cookie the server already read), plus the group of the page being looked at.
  const [openGroups, setOpenGroups] = useState<readonly NavGroupId[]>(initialOpenGroups);
  const [closedHere, setClosedHere] = useState<string | null>(null);

  // The unread count beside Inbox: read once, then every 60 seconds; a failed read shows no badge.
  useEffect(() => {
    let alive = true;
    const read = () => void fetchUnreadCount(storeFetch).then((count) => alive && setUnread(count));
    read();
    const timer = setInterval(read, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [storeFetch, pathname]);
  // Compare against the store-relative part of the URL ("/s/42/orders/7" → "/orders/7").
  const relativePath = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "/" : pathname;

  function isActive(linkPath: string, exact?: boolean) {
    if (exact) return relativePath === linkPath;
    // Prefix match: /orders matches /orders/123
    return relativePath === linkPath || relativePath.startsWith(linkPath + "/");
  }

  function toggleGroup(id: NavGroupId, isOpen: boolean) {
    setOpenGroups((before) => {
      const next = withGroup(before, id, !isOpen);
      document.cookie = openGroupsCookie(next);
      return next;
    });
    // Closing the group of the current page holds until the seller goes to another page.
    setClosedHere(isOpen ? `${id}|${pathname}` : null);
  }

  return (
    <Sidebar
      collapsible="icon"
      variant="floating"
      className="border-0 bg-transparent"
    >
      {/* Header: BrandMark collapses to the "M" tile in icon mode via sidebar CSS */}
      <SidebarHeader className="shrink-0 px-3 py-4">
        <div className="group-data-[collapsible=icon]:hidden">
          <BrandMark href="/" className="max-md:min-h-11" />
        </div>
        {/* Icon mode: just the "M" tile */}
        <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-lg font-semibold text-primary-foreground">
            M
          </div>
        </div>
      </SidebarHeader>

      {/* Workspace switcher (Blueprint §6.6) — replaces the static store-name chip */}
      <div className="shrink-0 px-2 pb-2">
        <StoreSwitcher />
      </div>

      <SidebarScrollArea>
      <SidebarContent>
        {NAV_GROUPS.map((group) => ({ group, links: group.links.filter((link) => roleSeesMenu(activeStore?.role, link.href)) }))
          // S8-B3: the menu shows only what the role may use (the backend is what enforces it); a group left empty is not shown.
          .filter(({ links }) => links.length > 0)
          .map(({ group, links }) => {
            const id = group.id === "home" ? null : group.id;
            const activeHere = links.some((link) => isActive(link.href, "exact" in link ? link.exact : false));
            const open = id === null || (closedHere !== `${id}|${pathname}` && (openGroups.includes(id) || activeHere));
            // A closed group still shows that messages are waiting inside it.
            const waiting = !open && links.some((link) => link.href === "/inbox") ? unreadBadge(unread) : "";
            return (
              <SidebarGroup key={group.id} className="py-0.5">
                {id === null ? null : (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`nav-group-${id}`}
                    onClick={() => toggleGroup(id, open)}
                    className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs font-semibold text-muted-foreground outline-hidden ring-sidebar-ring transition-colors group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 max-md:h-11"
                  >
                    <span className="min-w-0 flex-1 truncate">{group.label}</span>
                    {waiting === "" ? null : <span className="rounded-full bg-primary px-1.5 text-xs tabular-nums text-primary-foreground" aria-label={waiting + " unread messages"}>{waiting}</span>}
                    <ChevronDown className={cn("size-4 shrink-0 transition-transform", open ? "" : "-rotate-90")} aria-hidden="true" />
                  </button>
                )}
                {/* The icon rail has no headings, so it always shows every item. */}
                <SidebarGroupContent id={id === null ? undefined : `nav-group-${id}`} className={open ? undefined : "hidden group-data-[collapsible=icon]:block"}>
                  <SidebarMenu>
                    {links.map((link) => {
                      const active = isActive(link.href, "exact" in link ? link.exact : false);
                      const Icon = link.icon;
                      return (
                        <SidebarMenuItem key={link.href}>
                          <SidebarMenuButton
                            isActive={active}
                            tooltip={link.label}
                            render={<Link href={href(link.href)} aria-current={active ? "page" : undefined} />}
                            className="h-9 gap-3 rounded-lg text-sm font-medium data-active:font-semibold max-md:h-11"
                          >
                            {/* Active icon: flat primary tile */}
                            <span
                              className={
                                active
                                  ? "flex size-6 shrink-0 items-center justify-center rounded-md bg-primary"
                                  : undefined
                              }
                            >
                              <Icon className={active ? "size-3.5 text-primary-foreground" : "size-4"} />
                            </span>
                            <span>{link.label}</span>
                          </SidebarMenuButton>
                          {link.href === "/inbox" && unreadBadge(unread) !== "" ? <SidebarMenuBadge aria-label={unreadBadge(unread) + " unread messages"}>{unreadBadge(unread)}</SidebarMenuBadge> : null}
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
      </SidebarContent>
      </SidebarScrollArea>

      <SidebarFooter className="shrink-0 px-2 pb-3">
        <SidebarMenu className="gap-2">
          {activeStore && roleCan(activeStore.role, "products.write") && (
            <SidebarMenuItem>
              <PreviewStoreButton />
            </SidebarMenuItem>
          )}
          {/* "View My Store": outlined external CTA (blueprint §4.3) */}
          {activeStore && (
            <SidebarMenuItem>
              <div className="group-data-[collapsible=icon]:hidden">
                <Button
                  variant="clay-soft"
                  size="sm"
                  className="w-full justify-center max-md:h-11"
                  render={
                    <a
                      href={storeUrl(activeStore.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  View My Store <ExternalLink className="size-3" />
                </Button>
              </div>
              {/* Icon mode: just the external link icon */}
              <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <a
                        href={storeUrl(activeStore.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      />
                    }
                  >
                    <ExternalLink className="size-4" />
                    <span className="sr-only">View My Store</span>
                  </TooltipTrigger>
                  <TooltipContent side="right">View My Store</TooltipContent>
                </Tooltip>
              </div>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <UserMenu user={user} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
