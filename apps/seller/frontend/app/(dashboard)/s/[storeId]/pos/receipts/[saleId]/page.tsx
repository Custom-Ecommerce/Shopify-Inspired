"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/dashboard/shared/ErrorState";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { storeHref } from "@/lib/store-routes";
import {
  RECEIPT_PAPERS,
  paperOf,
  receiptErrorText,
  receiptLineName,
  receiptPageStyles,
  receiptProxyPath,
  receiptRows,
  receiptStateText,
  receiptTime,
  type PosSaleRead,
  type ReceiptPaper,
} from "@/lib/pos-receipt-view";

// Sprint 10 (S10-B3, EP-34.US03.T02): a counter receipt, as the sale stored it. 80 mm thermal roll or A4, printed with the browser's own dialog (a receipt
// printer is chosen there, or "Save as PDF" for a PDF). The portal never talks to a printer driver. A WhatsApp button shares the receipt as text.

type LoadState = { kind: "loading" } | { kind: "error"; status: number } | { kind: "ready"; data: PosSaleRead };

function ReceiptSheet({ data, paper }: { data: PosSaleRead; paper: ReceiptPaper }) {
  const { receipt } = data;
  return (
    <article className={`pr-sheet pr-${paper}`} aria-label={`Receipt ${receipt.receiptNumber}`}>
      <div className="pr-center">
        <div className="pr-store" dir="auto">{receipt.storeName}</div>
        {receipt.header ? <div className="pr-muted" dir="auto" style={{ whiteSpace: "pre-line" }}>{receipt.header}</div> : null}
      </div>
      <div className="pr-rule" />
      <div className="pr-row pr-muted">
        <span>Receipt</span>
        <span className="pr-strong">{receipt.receiptNumber}</span>
      </div>
      <div className="pr-row pr-muted">
        <span>{receiptTime(receipt.issuedAt)}</span>
        <span dir="auto">{receipt.register}</span>
      </div>
      <div className="pr-row pr-muted">
        <span>Cashier</span>
        <span dir="auto">{receipt.cashierName}</span>
      </div>
      {receipt.voided ? <div className="pr-void">VOID</div> : null}
      <div className="pr-rule" />
      {receipt.lines.map((line, index) => (
        <div key={index}>
          <div dir="auto">{receiptLineName(line)}</div>
          <div className="pr-row pr-muted">
            <span>
              {line.qty} x {line.unitPrice.toLocaleString("en-US")}
            </span>
            <span>{line.lineTotal.toLocaleString("en-US")}</span>
          </div>
        </div>
      ))}
      <div className="pr-rule" />
      {receiptRows(receipt).map((row) => (
        <div key={row.label} className={row.strong ? "pr-row pr-strong" : "pr-row"}>
          <span dir="auto">{row.label}</span>
          <span>{row.amount}</span>
        </div>
      ))}
      {receipt.footer ? (
        <>
          <div className="pr-rule" />
          <div className="pr-center pr-muted" dir="auto" style={{ whiteSpace: "pre-line" }}>
            {receipt.footer}
          </div>
        </>
      ) : null}
    </article>
  );
}

function ReceiptContent() {
  const storeFetch = useStoreFetch();
  const params = useParams<{ storeId: string; saleId: string }>();
  const search = useSearchParams();
  const [paper, setPaper] = useState<ReceiptPaper>(paperOf(search.get("paper")));
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(() => {
    setState({ kind: "loading" });
    storeFetch(receiptProxyPath(params.storeId, params.saleId), { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as PosSaleRead | null;
        setState(res.ok && data?.receipt ? { kind: "ready", data } : { kind: "error", status: res.status });
      })
      .catch(() => setState({ kind: "error", status: 0 }));
  }, [params.storeId, params.saleId, storeFetch]);

  useEffect(load, [load]);

  const ready = state.kind === "ready" ? state.data : null;
  const stateText = ready ? receiptStateText(ready.receipt) : null;

  return (
    <div className="pr-root flex min-w-0 flex-col gap-4 p-4 sm:p-8">
      {/* Raw on purpose: React would escape > and " in text children. The CSS is fixed; only the paper varies, from a closed set. */}
      <style dangerouslySetInnerHTML={{ __html: receiptPageStyles(paper) }} />

      <div className="pr-no-print flex flex-col gap-3">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Paper</legend>
          {RECEIPT_PAPERS.map((item) => (
            <Button
              key={item.value}
              type="button"
              variant={paper === item.value ? "default" : "outline"}
              className="h-12 min-w-28 px-4"
              aria-pressed={paper === item.value}
              onClick={() => setPaper(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-12 px-4" disabled={!ready} onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Print
          </Button>
          <Button type="button" variant="outline" className="h-12 px-4" disabled={!ready} onClick={() => window.print()}>
            Save as PDF
          </Button>
          {ready?.share ? (
            <Button variant="outline" className="h-12 px-4" render={<a href={ready.share.whatsappUrl} target="_blank" rel="noopener noreferrer" />}>
              <MessageCircle aria-hidden="true" />
              WhatsApp
            </Button>
          ) : null}
          <Button variant="ghost" className="h-12 px-4" render={<Link href={storeHref(params.storeId, "/pos")} />}>
            Back
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Print opens your browser&apos;s print window: choose the receipt printer, or &quot;Save as PDF&quot; for a PDF.
        </p>
        {stateText ? (
          <p className="rounded-lg border bg-muted/40 p-3 text-sm" role="status">
            {stateText}
          </p>
        ) : null}
      </div>

      {state.kind === "loading" ? (
        <div className="pr-no-print" aria-busy="true" aria-label="Loading">
          <Skeleton className="h-96 w-full max-w-xs rounded-lg" />
        </div>
      ) : null}

      {state.kind === "error" ? (
        <div className="pr-no-print">
          <ErrorState message={receiptErrorText(state.status)} onRetry={state.status === 403 || state.status === 404 ? undefined : load} />
        </div>
      ) : null}

      {ready ? <ReceiptSheet data={ready} paper={paper} /> : null}
    </div>
  );
}

export default function PosReceiptPage() {
  return (
    <Suspense fallback={null}>
      <ReceiptContent />
    </Suspense>
  );
}
