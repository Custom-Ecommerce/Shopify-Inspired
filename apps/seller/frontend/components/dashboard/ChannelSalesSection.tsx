import type { AnalyticsChannelSales } from "@markaz/contracts/analytics";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { CHANNEL_NOTE, cashierRows, channelCards, hasCounterSales, paymentRows, shiftRows, type FigureRow } from "@/lib/channel-report-view";

/**
 * Sprint 10 (S10-B5, EP-34.US05.T01): the analytics page's sales by channel (online store and counter), by payment method, by cashier and by cash shift.
 * Lists, not tables, so every row fits a 375 px screen. The cashier and shift lists show only when the period has a counter sale.
 */

function FigureList({ rows, empty, label }: { rows: FigureRow[]; empty: string; label: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-col" aria-label={label}>
      {rows.map((row) => (
        <li key={row.key} className="flex min-w-0 flex-col gap-0.5 border-b border-border/50 py-2 text-sm last:border-0">
          <span className="flex min-w-0 items-start justify-between gap-3">
            <span className="min-w-0 break-words font-medium" dir="auto">
              {row.name}
            </span>
            <span className="shrink-0 tabular-nums">{row.revenue}</span>
          </span>
          <span className="flex min-w-0 flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
            <span className="min-w-0 break-words">{row.sub}</span>
            <span className="tabular-nums">
              {row.orders} {row.orders === "1" ? "order" : "orders"}, tax {row.tax}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ChannelSalesSection({ channels }: { channels: AnalyticsChannelSales }) {
  const counter = hasCounterSales(channels);
  return (
    <div className="flex min-w-0 flex-col gap-6" data-slot="channel-sales">
      <SectionCard title="Sales by channel" description={CHANNEL_NOTE}>
        <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
          {channelCards(channels).map((card) => (
            <li key={card.key} className="flex min-w-0 flex-col gap-2 rounded-xl border border-border/60 p-4">
              <span className="text-sm font-medium text-muted-foreground">{card.label}</span>
              <span className="text-2xl font-semibold tabular-nums tracking-tight">{card.revenue}</span>
              <span className="text-xs text-muted-foreground">{card.detail}</span>
              <span className="block h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${card.share}%` }} />
              </span>
              <span className="text-xs text-muted-foreground">{card.share}% of revenue</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="By payment method">
        <FigureList rows={paymentRows(channels)} empty="No orders in this period." label="Sales by payment method" />
      </SectionCard>

      {counter ? (
        <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2">
          <SectionCard title="By cashier" description="Counter sales of each cashier">
            <FigureList rows={cashierRows(channels)} empty="No counter sales in this period." label="Sales by cashier" />
          </SectionCard>
          <SectionCard title="Cash shifts" description="The newest shifts with sales in this period">
            <FigureList rows={shiftRows(channels)} empty="No shifts in this period." label="Sales by shift" />
          </SectionCard>
        </div>
      ) : null}
    </div>
  );
}
