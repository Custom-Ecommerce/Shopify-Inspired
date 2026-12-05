"use client";

import { Moon, Sun } from "lucide-react";
import { storefrontThemeConfigOf } from "@markaz/storefront-data";
import { useColorMode } from "@markaz/storefront-data/client";
import { useStoreData } from "../../shared/context/StoreDataContext";

/*
 * D-129: the shopper's light / dark switch, through the shared hook (the cookie the server reads before paint; no theme-local switch). Without a choice of
 * their own the shopper sees the seller's mode. `icon` sits in the desktop header beside the other icons (36 px of the row, a 44 px target); `row` is the line
 * in the phone menu, where the header has no room.
 */
export function ModeToggle({ variant = "icon", className = "hidden md:flex" }: { variant?: "icon" | "row"; /** When the icon is shown. */ className?: string }) {
  const { store } = useStoreData();
  const { drawn, setMode } = useColorMode(storefrontThemeConfigOf(store).colorMode);
  const next = drawn === "dark" ? "light" : "dark";
  const Icon = drawn === "dark" ? Sun : Moon;
  const label = "Switch to " + next + " mode";

  if (variant === "row") {
    return (
      <button
        type="button"
        data-mode-toggle=""
        onClick={() => setMode(next)}
        className="flex min-h-11 w-full items-center gap-3 font-sans text-[13px] uppercase tracking-[0.08em] font-medium text-[var(--nav-mobile-text)] hover:opacity-70 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <Icon aria-hidden className="size-5" strokeWidth={1.25} />
        {next === "dark" ? "Dark mode" : "Light mode"}
      </button>
    );
  }
  return (
    <button
      type="button"
      data-mode-toggle=""
      aria-label={label}
      title={label}
      onClick={() => setMode(next)}
      className={className + " size-11 -m-1 items-center justify-center rounded-full hover:opacity-60 transition-opacity text-inherit cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-current"}
    >
      <Icon aria-hidden className="size-6 md:size-8" strokeWidth={1.25} />
    </button>
  );
}
