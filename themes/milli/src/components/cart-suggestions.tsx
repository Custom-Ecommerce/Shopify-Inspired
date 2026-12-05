"use client";

import Link from "next/link";
import { storePaths, useCart, recommendFor } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { Button } from "../ui/button";
import { Picture } from "./picture";
import { Price } from "./price";
import { useMilli } from "./store-context";

/**
 * A short cart leaves the drawer half empty: up to three more things from the store, the ones that can be added in one tap first. A product with options
 * is opened on its own page (one dialog at a time).
 */
export function CartSuggestions({ onNavigate }: { onNavigate: () => void }) {
  const { products } = useMilli();
  const { lines, add } = useCart();
  const inCart = new Set(lines.map((line) => line.productId));
  const open = products.filter((product) => !inCart.has(product.id) && product.availability !== "out_of_stock" && product.previewLabel === null);
  const picks = recommendFor([...open].sort((a, b) => Number(b.canQuickAdd) - Number(a.canQuickAdd)), null, 3);
  if (picks.length === 0) return null;
  return (
    <section aria-label="You may also like">
      <h3 className="pb-1 font-sans text-small font-bold">You may also like</h3>
      <ul>
        {picks.map((product) => (
          <li key={product.id} className="flex items-center gap-3 py-2">
            <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} className="w-12 shrink-0" sizes="48px" />
            <div className="min-w-0 flex-1">
              <Link href={storePaths.product(product.slug)} onClick={onNavigate} dir="auto" className="line-clamp-1 text-small underline-offset-4 hover:underline">
                {product.title}
              </Link>
              <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
            </div>
            {product.canQuickAdd ? (
              <Button variant="outline" size="md" onClick={() => add(product)} aria-label={"Add to cart: " + product.title}>
                Add
              </Button>
            ) : (
              <Button asChild variant="outline" size="md">
                <Link href={storePaths.product(product.slug)} onClick={onNavigate} aria-label={"Choose options: " + product.title}>
                  Options
                </Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
