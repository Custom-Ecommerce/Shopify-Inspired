"use client";

import { BrandDisplayProps } from "../../types";
import Image from "next/image";
import Link from "next/link";
import { paths } from "../../adapters/paths";
import { useStoreData } from "../../shared/context/StoreDataContext";
import { StilettoWordmark } from "./StilettoWordmark";
import { useState } from "react";

/**
 * The store's brand: its own logo when it has one. Without one, the theme demo shows the Stiletto wordmark, and a live store shows its own name (never the
 * theme's, which is not the seller's brand). `compact` is for the small bars of the checkout, tracking and review pages.
 */
export function BrandDisplay({ brand, className, compact = false }: BrandDisplayProps) {
  const { store } = useStoreData();
  const [imageFailed, setImageFailed] = useState(false);

  const showImage = Boolean(brand.logo) && !imageFailed;
  const showWordmark = !brand.logo && store?.mode === "demo";

  return (
    <Link
      href={brand.href || paths.home}
      className={`flex min-w-0 items-center justify-start transition-opacity hover:opacity-80 ${className || ""}`}
    >
      {showImage ? (
        <Image
          src={brand.logo as string}
          alt={brand.name}
          width={200}
          height={64}
          className="h-full w-auto object-contain object-left"
          unoptimized
          onError={() => setImageFailed(true)}
        />
      ) : showWordmark ? (
        <StilettoWordmark className={`w-auto max-w-full ${compact ? "h-4" : "h-5 md:h-6"}`} />
      ) : (
        <span
          dir="auto"
          className={`block min-w-0 max-w-full font-serif uppercase leading-tight tracking-tight [overflow-wrap:anywhere] ${compact ? "truncate text-[15px]" : "line-clamp-2 text-[15px] max-md:text-center md:max-w-[280px] md:text-[24px]"}`}
        >
          {brand.name}
        </span>
      )}
    </Link>
  );
}
