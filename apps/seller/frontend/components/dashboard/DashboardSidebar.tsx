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
  SidebarGroupLabel,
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
import { roleSeesMenu } from "@/lib/role-menu";
import { roleCan } from "@/lib/role-access";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { fetchUnreadCount, unreadBadge } from "@/lib/support";
import {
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
 * Used by DashboardSidebar and DashboardBreadcrumb (import from here).
 * Blueprint §4.3: 4 groups, plus Categories (EP-01) for 16 destinations.
 *
 * `href`s are STORE-RELATIVE (e.g. "/orders"); they are resolved to
 * `/s/<storeId>/orders` with the store-aware `href()` helper at render time.
 */
export const NAV_GROUPS = [
  {
    label: "Store",
    links: [
      { href: "/", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/products", label: "Products", icon: Package },
      // S11-B9b: the storefront's theme, look and words.
      { href: "/online-store", label: "Online store", icon: Palette },
      { href: "/categories", label: "Categories", icon: FolderTree },
      // Sprint 7 (S7-B2): the store's pictures and videos, with where each is used.
      { href: "/media", label: "Media", icon: Images },
      { href: "/orders", label: "Orders", icon: ShoppingCart },
      { href: "/pos", label: "POS", icon: Store },
      // Sprint 7 (S7-B4): messages shoppers sent through the store's contact form, with the unread count.
      { href: "/inbox", label: "Inbox", icon: MessageSquare },
      // Sprint 5 EP-10.US02: the customers who ordered, with private notes.
      { href: "/customers", label: "Customers", icon: Contact },
      // Sprint 5 EP-11.US02: the phones and emails the store refuses orders from.
      { href: "/blocklist", label: "Blocklist", icon: Ban },
      { href: "/inventory", label: "Inventory", icon: Archive },
      { href: "/returns", label: "Returns", icon: RotateCcw },
      { href: "/reviews", label: "Reviews", icon: Star },
      // Sprint 5 EP-28: carts shoppers left behind, with a WhatsApp link for each.
      { href: "/abandoned-carts", label: "Abandoned carts", icon: ShoppingBasket },
    ],
  },
  {
    label: "Marketing",
    links: [
      { href: "/discounts", label: "Discounts", icon: Tag },
      { href: "/referrals", label: "Referrals", icon: Users },
      { href: "/broadcast", label: "Broadcast", icon: Megaphone },
      { href: "/blog", label: "Blog & Lookbook", icon: BookOpen },
      // Sprint 7 (S7-B3): the static pages (about, contact, shipping, returns, privacy) and their footer links.
      { href: "/pages", label: "Pages", icon: FileText },
    ],
  },
  {
    label: "Finance & Analytics",
    links: [
      { href: "/analytics", label: "Analytics", icon: BarChart },
      { href: "/earnings", label: "Earnings", icon: DollarSign },
      { href: "/billing", label: "Billing & Payments", icon: CreditCard },
    ],
  },
  {
    label: "Settings",
    links: [
      { href: "/store", label: "Store Settings", icon: Settings },
      { href: "/domain", label: "Domain", icon: Globe },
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

export function DashboardSidebar() {
  const { user, storeId, activeStore } = useDashboard();
  const href = useStoreHref();
  const pathname = usePathname();
  const basePath = storeBasePath(storeId);
  const storeFetch = useStoreFetch();
  const [unread, setUnread] = useState<number | null>(null);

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
  const rootDomainUrl = process.env.NEXT_PUBLIC_ROOT_DOMAIN_URL || "localhost:3000";
  const protocol = rootDomainUrl.includes("localhost") ? "http" : "https";

  // Compare against the store-relative part of the URL ("/s/42/orders/7" → "/orders/7").
  const relativePath = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "/" : pathname;

  function isActive(linkPath: string, exact?: boolean) {
    if (exact) return relativePath === linkPath;
    // Prefix match: /orders matches /orders/123
    return relativePath === linkPath || relativePath.startsWith(linkPath + "/");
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
          <BrandMark href="/" />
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
          .map(({ group, links }) => (
          <SidebarGroup key={group.label}>
            {/* Group labels hidden in icon mode by the sidebar primitive */}
            <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {links.map((link) => {
                  const active = isActive(link.href, "exact" in link ? link.exact : false);
                  const Icon = link.icon;
                  return (
                    <SidebarMenuItem key={link.href}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={link.label}
                        render={<Link href={href(link.href)} />}
                        className="h-9 gap-3 rounded-lg text-sm font-medium data-active:font-semibold"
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
        ))}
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
                  className="w-full justify-center"
                  render={
                    <a
                      href={`${protocol}://${activeStore.slug}.${rootDomainUrl}`}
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
                        href={`${protocol}://${activeStore.slug}.${rootDomainUrl}`}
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
