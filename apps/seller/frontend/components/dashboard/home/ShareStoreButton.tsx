"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Sprint 15 phase 5 (C2): shares the store's link with the phone's own share sheet, or copies it where there is none. Nothing is sent by us.
 */
export function ShareStoreButton({ url, storeName, label = "Share store link", className }: { url: string; storeName: string; label?: string; className?: string }) {
  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: storeName, url });
        return;
      } catch (err) {
        // The seller closed the share sheet: that is not a failure. Anything else falls back to copying.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Store link copied.");
    } catch {
      toast.error(`Could not copy. Your store link is ${url}`);
    }
  }

  return (
    <Button type="button" variant="clay-soft" className={cn("min-h-11", className)} onClick={() => void share()}>
      <Share2 className="size-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
