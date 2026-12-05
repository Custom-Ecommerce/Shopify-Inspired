"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { storePaths, type ProductCardVM, type ProductDetailVM, galleryFor } from "@markaz/storefront-data";
import { useBrowserProduct } from "@markaz/storefront-data/client";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { BuyButtons, BuyPrice, OptionPickers, useBuy } from "./buy-box";
import { Picture } from "./picture";
import { Notice, Skeleton } from "./states";

/** Quick add for a product with options. A storefront that cannot load a product in the browser sends the shopper to the product page instead. */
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
    <Sheet open={card !== null && status !== "unsupported"} onOpenChange={(open) => !open && onClose()} side="center" title={card?.title ?? "Product"} hideTitle>
      {product && product.slug === slug ? (
        <QuickViewBody product={product} onAdded={onAdded} onNavigate={onClose} />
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
        <div role="status" className="grid gap-6 p-4 pt-18 md:grid-cols-2 md:p-6">
          <span className="sr-only">Loading</span>
          <Skeleton className="aspect-square rounded-none md:aspect-[4/5]" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-12" />
            <Skeleton className="h-13" />
          </div>
        </div>
      )}
    </Sheet>
  );
}

function QuickViewBody({ product, onAdded, onNavigate }: { product: ProductDetailVM; onAdded: () => void; onNavigate: () => void }) {
  const buy = useBuy(product);
  const image = galleryFor(product.gallery, buy.selection.imageId)[0] ?? product.image;
  return (
    <div className="flex min-h-0 flex-col overflow-y-auto md:grid md:grid-cols-2">
      <Picture image={image} label={product.title} ratio="aspect-square md:aspect-auto md:h-full md:min-h-[30rem]" className="w-full shrink-0" sizes="(min-width: 768px) 360px, 100vw" imgClassName="object-top" eager />
      <div className="flex flex-col gap-5 p-4 md:p-6 md:pt-16">
        <div className="flex flex-col gap-2">
          <h2 dir="auto" className="text-h2">
            {product.title}
          </h2>
          <BuyPrice product={product} buy={buy} />
        </div>
        <OptionPickers product={product} buy={buy} idPrefix="quick" />
        <BuyButtons buy={buy} onAdded={onAdded} />
        <Button asChild variant="link" size="bare" className="self-start text-small">
          <Link href={storePaths.product(product.slug)} onClick={onNavigate}>
            View full details
          </Link>
        </Button>
      </div>
    </div>
  );
}
