import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import Image from "next/image";
import Link from "next/link";
import React from "react";

export interface BrandView {
  name: string;
  /** The logo the admin uploaded (site settings), with its alt text. Without one the first letter of the name is the mark. */
  logo?: { url: string; alt: string } | null;
}

/** The brand name and mark. Sprint 15 phase 3: the name and the logo come from the site settings when the page passes them, and from the code's brand name otherwise. */
export function BrandMark({ className, href = "/", brand, ...props }: Omit<React.ComponentProps<typeof Link>, "href"> & { href?: string; brand?: BrandView }) {
  const name = brand?.name ?? BRAND.name;
  const logo = brand?.logo ?? null;
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      {...props}
    >
      {logo !== null ? (
        <Image src={logo.url} alt={logo.alt} width={160} height={32} className="h-8 w-auto max-w-40 shrink-0 object-contain" />
      ) : (
        <>
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary font-heading text-lg font-semibold text-primary-foreground"
            aria-hidden="true"
          >
            {name.charAt(0)}
          </div>
          <span className="truncate font-heading text-xl font-semibold tracking-tight text-foreground">{name}</span>
        </>
      )}
      {/* The link's name is what is seen, then where it goes. */}
      <span className="sr-only">, home page</span>
    </Link>
  );
}
