"use client";

import Link from "next/link";
import { aboutOf, storePaths, type ProductCardVM, type StoreVM } from "@markaz/storefront-data";
import { cn } from "../../lib/cn";
import { Button } from "../../ui/button";
import { Picture } from "../picture";
import { useMilli } from "../store-context";

/*
 * "About <store>": the seller's own description. Nothing when they wrote none. The picture is the store's banner when the hero is not already showing it,
 * else its logo, else two pictures of its own
 * products that the rows above have not shown, else the words alone. The link goes to the About page, or Contact, only when the footer links one.
 */
export function Story({ store, products }: { store: StoreVM; products: ProductCardVM[] }) {
  const { helpLinks } = useMilli();
  // S11-B9d1: the seller's About words and picture (else the description); nothing when switched off or unwritten.
  const about = aboutOf(store);
  if (!about) return null;
  const heroShowsBanner = !store.themeConfig?.heroImageUrl && Boolean(store.bannerUrl);
  const banner = about.imageUrl ?? (heroShowsBanner ? null : (store.bannerUrl ?? null));
  const pair = banner || store.logoUrl ? [] : products.filter((product) => product.image).slice(0, 2);
  const link = helpLinks.find((item) => item.href === storePaths.page("about")) ?? helpLinks.find((item) => item.href === storePaths.page("contact"));
  const hasPicture = Boolean(banner || store.logoUrl || pair.length === 2);

  return (
    <section aria-labelledby="story-heading" className="m-section">
      <div className="bg-surface">
        <div className={cn("m-wrap grid items-center gap-8 py-10 lg:gap-20 lg:py-20", hasPicture && "lg:grid-cols-2")}>
          {banner ? (
            <img src={banner} alt="" loading="lazy" width={1200} height={900} className="aspect-[4/3] w-full object-cover" />
          ) : store.logoUrl ? (
            <div className="flex aspect-[4/3] items-center justify-center bg-background p-10">
              <img src={store.logoUrl} alt="" loading="lazy" width={320} height={160} className="max-h-40 w-auto max-w-full object-contain" />
            </div>
          ) : pair.length === 2 ? (
            // Two pictures, the second set lower: the shop's own goods, not a stock scene.
            <div aria-hidden className="grid grid-cols-2 items-start gap-3 lg:gap-5">
              <Picture image={pair[0]!.image} label={pair[0]!.title} sizes="(min-width: 1024px) 25vw, 50vw" />
              <Picture image={pair[1]!.image} label={pair[1]!.title} sizes="(min-width: 1024px) 25vw, 50vw" className="mt-10" />
            </div>
          ) : null}
          <div className={cn("flex min-w-0 flex-col items-start gap-5", !hasPicture && "mx-auto max-w-prose items-center text-center")}>
            <h2 id="story-heading" dir="auto" className="text-h2">
              {about.title}
            </h2>
            <p dir="auto" className="line-clamp-8 max-w-prose font-heading text-h3 whitespace-pre-line text-subtle">
              {about.text}
            </p>
            {link ? (
              <Button asChild variant="outline">
                <Link href={link.href}>
                  <span dir="auto">{link.label}</span>
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
