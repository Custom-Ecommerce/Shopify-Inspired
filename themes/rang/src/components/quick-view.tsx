"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { galleryFor, storePaths, type ProductCardVM, type ProductDetailVM } from "@markaz/storefront-data";
import { useBrowserProduct } from "@markaz/storefront-data/client";
import { smallOf } from "../lib/assets";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { BuyButtons, BuyPrice, OptionPickers, useBuy } from "./buy-box";
import { Picture } from "./picture";
import { Notice, Skeleton } from "./states";

/*
 * Quick view: thumbnails, the picture, then the name, price, a few words, the options and the button. A window on wide screens, a sheet from the bottom on
 * phones. A storefront that cannot load a product in the browser sends the shopper to the product page instead.
 */
export function QuickView({ card, onClose, onAdded }: { card: ProductCardVM | null; onClose: () => void; onAdded: () => void }) {
  const router = useRouter();
  const { status, product } = useBrowserProduct(card?.slug ?? null);
  const slug = card?.slug;

  useEffect(() => {
    if (status !== "unsupported" || !slug) return;
    onClose();
    router.push(storePaths.product(slug));
  }, [status, slug, onClose, router]);

  return (
    <Sheet open={card !== null && status !== "unsupported"} onOpenChange={(open) => !open && onClose()} side="center" title={card ? "Quick view: " + card.title : "Quick view"} hideTitle>
      {product && product.slug === slug ? (
        <QuickViewBody key={product.id} product={product} onAdded={onAdded} onNavigate={onClose} />
      ) : status === "error" || status === "not_found" ? (
        <Notice
          role="alert"
          icon={TriangleAlert}
          title="We could not load this product"
          action={
            <Button asChild>
              <Link href={storePaths.product(slug ?? "")} onClick={onClose}>
                Open its page
              </Link>
            </Button>
          }
        />
      ) : (
        <div role="status" className="grid gap-6 p-4 pt-16 md:grid-cols-2 md:p-6">
          <span className="sr-only">Loading</span>
          <Skeleton className="aspect-square md:aspect-[3/4]" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-12" />
            <Skeleton className="h-control" />
          </div>
        </div>
      )}
    </Sheet>
  );
}

function QuickViewBody({ product, onAdded, onNavigate }: { product: ProductDetailVM; onAdded: () => void; onNavigate: () => void }) {
  const buy = useBuy(product);
  const images = galleryFor(product.gallery, buy.selection.imageId);
  const [picked, setPicked] = useState(0);
  const lead = images[0]?.url;
  useEffect(() => setPicked(0), [lead]);
  const image = images[picked] ?? images[0] ?? product.image;
  return (
    <div className="flex min-h-0 flex-col overflow-y-auto md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-2">
      <div className="flex min-w-0 gap-2 p-4 pb-0 pe-16 md:p-5 md:pe-0">
        {images.length > 1 ? (
          <ul aria-label="Choose a picture" className="flex max-h-56 w-14 shrink-0 flex-col gap-2 overflow-y-auto md:max-h-[34rem]">
            {images.slice(0, 8).map((entry, index) => (
              <li key={entry.url + index}>
                <button type="button" aria-label={"Picture " + (index + 1)} aria-current={index === picked || undefined} onClick={() => setPicked(index)} className="block w-full overflow-hidden rounded-field border-2 border-transparent aria-current:border-foreground">
                  <img src={smallOf(entry.url)} alt="" width={56} height={75} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <Picture image={image} label={product.title} className="min-w-0 flex-1 self-start max-md:max-h-72" sizes="(min-width: 768px) 420px, 70vw" imgClassName="object-top" eager />
      </div>
      <div className="flex min-w-0 flex-col gap-4 p-4 max-md:pb-0 md:overflow-y-auto md:p-6 md:pt-14">
        <div className="flex flex-col gap-2">
          <h2 dir="auto" className="text-h2 break-words">
            {product.title}
          </h2>
          <BuyPrice product={product} buy={buy} />
        </div>
        {product.description ? (
          <p dir="auto" className="line-clamp-3 text-small text-subtle">
            {product.description}
          </p>
        ) : null}
        <OptionPickers product={product} buy={buy} idPrefix="quick" />
        <div className="max-md:sticky max-md:bottom-0 max-md:z-(--z-raised) max-md:order-last max-md:-mx-4 max-md:border-t max-md:border-border max-md:bg-popover max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <BuyButtons buy={buy} onAdded={onAdded} />
        </div>
        <Button asChild variant="link" size="bare" className="self-start text-small">
          <Link href={storePaths.product(product.slug)} onClick={onNavigate}>
            View full details
          </Link>
        </Button>
      </div>
    </div>
  );
}
