"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Monitor, Moon, Sun, UserCog } from "lucide-react";
import { FONT_PAIRINGS, THEMES, isFontId, isThemeId, type ColorMode, type FontId, type ThemeId } from "@markaz/design-tokens";
import { chooseFont, chooseTheme, clearFontChoice, clearThemeChoice, rememberMode, savedFontChoice, savedThemeChoice } from "@markaz/design-tokens/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { useStoreHref } from "@/lib/dashboard-context";
import type { DashboardUser } from "@/lib/types/dashboard";

function initials(name?: string | null) {
  if (!name) return "S";
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserMenu({ user }: { user: DashboardUser }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  // Sprint 15a: which of the four platform themes is on <html> (read after mount: the server chose it, the cookie or the platform default).
  const [themeId, setThemeId] = useState<ThemeId | "">("");
  // Whether this browser has its own choice (the cookie): "Use platform default" is only offered when it would change something.
  const [own, setOwn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Phase 5: the user's own font pairing; "" is "use platform default".
  const [font, setFont] = useState<FontId | "">("");
  const href = useStoreHref();
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setThemeId(isThemeId(current) ? current : "");
    setOwn(savedThemeChoice().theme !== null);
    setFont(savedFontChoice() ?? "");
  }, [menuOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent" />
        }
      >
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary-ink">{initials(user?.name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col overflow-hidden text-left">
          <span className="truncate text-sm font-medium">{user?.name || "Seller"}</span>
          <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-60">
        <DropdownMenuItem render={<Link href={href("/account")} />}>
          <UserCog className="size-3.5" /> Account
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuRadioGroup
          value={themeId}
          onValueChange={(value) => {
            if (!isThemeId(value)) return;
            chooseTheme(value);
            setThemeId(value);
            setOwn(true);
          }}
        >
          {THEMES.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-border" style={{ backgroundColor: option.preview.light[2] }} />
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuItem
          disabled={!own}
          closeOnClick={false}
          onClick={() => {
            setThemeId(clearThemeChoice());
            setOwn(false);
          }}
        >
          Use platform default
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mode</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => {
            setTheme(value);
            rememberMode(value as ColorMode);
          }}
        >
          <DropdownMenuRadioItem value="light">
            <Sun className="size-3.5" /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon className="size-3.5" /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="size-3.5" /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Font</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuRadioGroup
          value={font}
          onValueChange={(value) => {
            if (value === "") {
              clearFontChoice();
              setFont("");
              return;
            }
            if (!isFontId(value)) return;
            chooseFont(value);
            setFont(value);
          }}
        >
          <DropdownMenuRadioItem value="">Use platform default</DropdownMenuRadioItem>
          {FONT_PAIRINGS.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={loggingOut} onClick={handleLogout}>
          <LogOut className="size-3.5" />
          {loggingOut ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
