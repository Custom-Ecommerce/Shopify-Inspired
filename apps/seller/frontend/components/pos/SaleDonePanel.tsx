"use client";

import Link from "next/link";
import { CheckCircle2, FileDown, MessageCircle, Printer } from "lucide-react";
import { posWhatsappUrl, type PosReceipt, type PosSaleView } from "@markaz/contracts/pos";
import { Button } from "@/components/ui/button";
import { formatRs } from "@/lib/format";
import { storeHref } from "@/lib/store-routes";

/**
 * Sprint 10 (S10-B4): the sale is saved. The receipt number, the total and the change, then Print (80 mm), Save PDF (the A4 page through the browser's print
 * window) and WhatsApp. New sale returns to the search box.
 */
export function SaleDonePanel({ storeId, done, onNext }: { storeId: string; done: { sale: PosSaleView; receipt: PosReceipt }; onNext: () => void }) {
  const { sale, receipt } = done;
  const receiptHref = (paper: "80mm" | "a4") => `${storeHref(storeId, `/pos/receipts/${encodeURIComponent(sale.id)}`)}?paper=${paper}`;
  return (
    <section aria-label="Sale saved" className="flex flex-col gap-3 rounded-lg border bg-card p-4" role="status">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Sale saved, receipt {receipt.receiptNumber}</p>
          <p className="text-sm text-muted-foreground">
            Total {formatRs(receipt.total)}, paid {formatRs(receipt.paid)}
          </p>
        </div>
        {receipt.change > 0 ? (
          <p className="shrink-0 rounded-lg bg-accent px-3 py-2 text-right text-accent-foreground">
            <span className="block text-sm">Change</span>
            <span className="block text-2xl font-semibold tabular-nums">{formatRs(receipt.change)}</span>
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="h-12 px-4" render={<Link href={receiptHref("80mm")} target="_blank" rel="noopener" />}>
          <Printer aria-hidden="true" />
          Print
        </Button>
        <Button variant="outline" className="h-12 px-4" render={<Link href={receiptHref("a4")} target="_blank" rel="noopener" />}>
          <FileDown aria-hidden="true" />
          Save PDF
        </Button>
        <Button variant="outline" className="h-12 px-4" render={<a href={posWhatsappUrl(receipt)} target="_blank" rel="noopener noreferrer" />}>
          <MessageCircle aria-hidden="true" />
          WhatsApp
        </Button>
        <Button variant="secondary" className="h-12 px-4" onClick={onNext}>
          New sale
        </Button>
      </div>
    </section>
  );
}
