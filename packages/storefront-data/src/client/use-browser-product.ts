"use client";

import { useEffect, useState } from "react";
import type { StorefrontTransport } from "../transport/types";
import { toProductDetailVM } from "../view-models/product-detail";
import type { ProductDetailVM } from "../view-models/product-detail";
import { useOrderTransport } from "./context";

/*
 * Sprint 11 (Milli): one product loaded in the browser through THIS storefront's transport (quick view; a theme demo's product page). A demo transport can
 * read a product. The live browser transport cannot yet, and answers "unsupported": a theme then sends the shopper to the product page. It never falls back
 * to demo data (useProduct's default transport would, on a live store).
 */
export interface UseBrowserProductResult {
  status: "idle" | "loading" | "ready" | "not_found" | "error" | "unsupported";
  product: ProductDetailVM | null;
}

const IDLE: UseBrowserProductResult = { status: "idle", product: null };

export function useBrowserProduct(slug: string | null): UseBrowserProductResult {
  const transport = useOrderTransport() as Partial<Pick<StorefrontTransport, "getProduct">>;
  const [state, setState] = useState<UseBrowserProductResult>(IDLE);

  useEffect(() => {
    if (slug === null) {
      setState(IDLE);
      return;
    }
    if (typeof transport.getProduct !== "function") {
      setState({ status: "unsupported", product: null });
      return;
    }
    let current = true;
    setState({ status: "loading", product: null });
    transport.getProduct(slug).then(
      (dto) => {
        if (current) setState(dto ? { status: "ready", product: toProductDetailVM(dto) } : { status: "not_found", product: null });
      },
      () => {
        if (current) setState({ status: "error", product: null });
      },
    );
    return () => {
      current = false;
    };
  }, [slug, transport]);

  return state;
}
