"use client";

// SIGN_OUT_CHECKED: the redirect happens only after the server confirms the cookie is cleared.
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { FONT_PAIRINGS, THEMES, isThemeId, type ColorMode, type FontId, type ThemeId } from "@markaz/design-tokens";
import { chooseFont, chooseTheme, clearFontChoice, clearThemeChoice, rememberMode, savedFontChoice, savedThemeChoice } from "@markaz/design-tokens/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/contracts";

export function UserMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { theme: mode, setTheme } = useTheme();
  // Sprint 15a: which of the four platform themes is on <html> (read after mount: the server chose it from the cookie or the platform default).
  const [themeId, setThemeId] = useState<ThemeId | "">("");
  // Whether this browser has its own choice (the cookie), so "Use platform default" is only offered when it would change something.
  const [own, setOwn] = useState(false);
  // Phase 5: the user's own font pairing; null is "use platform default".
  const [font, setFont] = useState<FontId | null>(null);
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setThemeId(isThemeId(current) ? current : "");
    setOwn(savedThemeChoice().theme !== null);
    setFont(savedFontChoice());
  }, [open]);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setPending(true);
    try {
      const response = await fetch("/api/session", { method: "DELETE" });
      if (!response.ok) throw new Error("sign-out refused");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Your session is still active. Try again.");
      setPending(false);
    }
  }

  const initials =
    user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A";

  return (
    <div ref={ref} className="relative">
      <Button ref={triggerRef} variant="ghost" size="icon" aria-label="Account menu" aria-controls="account-panel" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-ink">{initials}</span>
      </Button>
      {open ? (
        <div id="account-panel" role="group" aria-label="Account" className="mz-pop absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-60 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-sm">
          <div className="flex flex-col gap-0.5 px-2 py-1.5">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <Badge variant="secondary" className="mt-2 w-fit">
              Operator
            </Badge>
          </div>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <Link
            href="/account"
            className="flex min-h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setOpen(false)}
          >
            <UserRound className="size-3.5" aria-hidden="true" />
            Account
          </Link>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <p id="theme-menu-label" className="px-2 py-1 text-xs font-medium text-muted-foreground">Appearance</p>
          <div role="radiogroup" aria-labelledby="theme-menu-label" className="flex flex-col">
            {THEMES.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={themeId === option.id}
                className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:font-medium"
                onClick={() => {
                  chooseTheme(option.id);
                  setThemeId(option.id);
                  setOwn(true);
                }}
              >
                <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-border" style={{ backgroundColor: option.preview.light[2] }} />
                <span className="flex-1">{option.label}</span>
                {themeId === option.id ? <span className="text-xs text-muted-foreground">Selected</span> : null}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!own}
            className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
            onClick={() => {
              const next = clearThemeChoice();
              setThemeId(next);
              setOwn(false);
            }}
          >
            Use platform default
          </button>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <p id="mode-menu-label" className="px-2 py-1 text-xs font-medium text-muted-foreground">Mode</p>
          <div role="radiogroup" aria-labelledby="mode-menu-label" className="flex flex-col">
            {([["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:font-medium"
                onClick={() => {
                  setTheme(value);
                  rememberMode(value as ColorMode);
                }}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span className="flex-1">{label}</span>
                {mode === value ? <span className="text-xs text-muted-foreground">Selected</span> : null}
              </button>
            ))}
          </div>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <p id="font-menu-label" className="px-2 py-1 text-xs font-medium text-muted-foreground">Font</p>
          <div role="radiogroup" aria-labelledby="font-menu-label" className="flex flex-col">
            {([[null, "Use platform default"], ...FONT_PAIRINGS.map((pairing) => [pairing.id, pairing.label] as const)] as ReadonlyArray<readonly [FontId | null, string]>).map(([value, label]) => (
              <button
                key={value ?? "default"}
                type="button"
                role="radio"
                aria-checked={font === value}
                className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:font-medium"
                onClick={() => {
                  if (value === null) clearFontChoice();
                  else chooseFont(value);
                  setFont(value);
                }}
              >
                <span className="flex-1">{label}</span>
                {font === value ? <span className="text-xs text-muted-foreground">Selected</span> : null}
              </button>
            ))}
          </div>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <Button variant="ghost" size="sm" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={pending} onClick={signOut}>
            <LogOut />
            Sign out
          </Button>
        </div>
      ) : null}
    </div>
  );
}
