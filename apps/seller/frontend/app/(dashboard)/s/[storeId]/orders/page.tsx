import type { DashboardOrderListItem, DashboardOrderListResponse, DashboardOrderStatus } from "@markaz/contracts";
import { Suspense } from "react";
import Link from "next/link";
import { ShoppingCart, X } from "lucide-react";
import { resolveStorePage } from "@/lib/resolve-store-page";
import { storeHref } from "@/lib/store-routes";
import { formatDate, formatRs as money } from "@/lib/format";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { DataTable } from "@/components/dashboard/shared/DataTable";
import type { ColumnDef } from "@/components/dashboard/shared/DataTable";
import { EmptyState } from "@/components/dashboard/shared/EmptyState";
import { ErrorState } from "@/components/dashboard/shared/ErrorState";
import { ConfirmationBadge, RiskFlagChips } from "@/components/dashboard/orders/ConfirmationBits";
import { OrderCheckbox, OrderSelectionBar, OrderSelectionProvider, SelectPageCheckbox } from "@/components/dashboard/orders/OrderSelection";
import { SalesExportButton } from "@/components/dashboard/SalesExportButton";
import {
  ORDER_STATUS_LABEL,
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/dashboard/shared/StatusBadge";

// EP-02 OB-1b: the seller order list. Server-rendered from GET /api/orders, like the products page. Every filter lives in
// the URL (status, q, from, to, channel, page), so the back button and a reload keep them.

const PAYLOAD_API_URL = process.env.SELLER_BACKEND_API_URL || "http://localhost:4001";
const PAGE_SIZE = 20;
const SEARCH_MAX_LENGTH = 40;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** Where an order was made: the web store or the counter. */
const CHANNEL_LABEL: Record<string, string> = { online: "Online store", pos: "Counter (POS)" };
const FIELD = "h-11 md:h-8";

/** The tabs, in flow order. Returned is added only when the store has returned orders (EP-13). */
const STATUS_TABS: readonly DashboardOrderStatus[] = ["pending", "confirmed", "processing", "dispatched", "delivered", "cancelled"];
const ALL_STATUSES: readonly string[] = [...STATUS_TABS, "returned"];

type SearchParams = Record<string, string | string[] | undefined>;

interface OrderFilters {
  status: string;
  q: string;
  from: string;
  to: string;
  page: number;
  /** Sprint 5 EP-11.US01: "unconfirmed" shows only the orders waiting for the seller's phone confirmation. */
  confirmation: string;
  /** "online", "pos" or "" for both. */
  channel: string;
}

const single = (value: string | string[] | undefined): string => (typeof value === "string" ? value : "");

/** What the URL asks for, cleaned: an unknown status or a malformed date is simply ignored. */
function readFilters(search: SearchParams): OrderFilters {
  const status = single(search.status);
  const from = single(search.from);
  const to = single(search.to);
  return {
    status: ALL_STATUSES.includes(status) ? status : "",
    q: single(search.q).trim().slice(0, SEARCH_MAX_LENGTH),
    from: DAY_PATTERN.test(from) ? from : "",
    to: DAY_PATTERN.test(to) ? to : "",
    page: Math.max(1, Number.parseInt(single(search.page), 10) || 1),
    confirmation: single(search.confirmation) === "unconfirmed" ? "unconfirmed" : "",
    channel: single(search.channel) in CHANNEL_LABEL ? single(search.channel) : "",
  };
}

/** The query string for a set of filters, without empty values and without page=1. */
function queryOf(filters: OrderFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.q) query.set("q", filters.q);
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  if (filters.confirmation) query.set("confirmation", filters.confirmation);
  if (filters.channel) query.set("channel", filters.channel);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.toString();
}

function ordersHref(storeId: string, filters: OrderFilters): string {
  const query = queryOf(filters);
  return storeHref(storeId, query ? `/orders?${query}` : "/orders");
}

async function fetchOrders(token: string, storeId: string, filters: OrderFilters): Promise<DashboardOrderListResponse | null> {
  const query = new URLSearchParams(queryOf(filters));
  query.set("limit", String(PAGE_SIZE));
  try {
    const res = await fetch(`${PAYLOAD_API_URL}/api/orders?${query.toString()}`, {
      headers: { Authorization: `JWT ${token}`, "x-store-id": storeId },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as DashboardOrderListResponse;
  } catch {
    return null;
  }
}


function PaymentCell({ order }: { order: DashboardOrderListItem }) {
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="text-xs text-muted-foreground">{order.paymentMethod ? PAYMENT_METHOD_LABEL[order.paymentMethod] : "—"}</span>
      <PaymentStatusBadge status={order.paymentStatus} />
    </span>
  );
}

function buildOrderColumns(storeId: string, pageIds: readonly string[]): ColumnDef<DashboardOrderListItem>[] {
  return [
    {
      header: <SelectPageCheckbox ids={pageIds} />,
      render: (o) => <OrderCheckbox id={o.id} label={`Select order ${o.orderId}`} />,
      className: "w-11 px-0",
    },
    {
      header: "Order",
      render: (o) => (
        <Link
          href={storeHref(storeId, `/orders/${o.id}`)}
          className="font-mono text-xs text-foreground underline-offset-4 hover:underline"
        >
          {o.orderId}
        </Link>
      ),
    },
    {
      header: "Status",
      render: (o) => (
        <span className="flex flex-col items-start gap-1">
          <OrderStatusBadge status={o.status} />
          <ConfirmationBadge status={o.confirmationStatus} />
        </span>
      ),
    },
    { header: "Payment", render: (o) => <PaymentCell order={o} /> },
    { header: "Flags", render: (o) => <RiskFlagChips flags={o.riskFlags} />, className: "hidden lg:table-cell" },
    { header: "Customer", render: (o) => o.customerName ?? "—" },
    { header: "City", render: (o) => o.city ?? "—", className: "hidden md:table-cell" },
    {
      header: "Total",
      render: (o) => <span className="tabular-nums font-medium">{money(o.total)}</span>,
      className: "text-right",
    },
    {
      header: "Date",
      render: (o) => <span className="text-xs text-muted-foreground tabular-nums">{formatDate(o.createdAt)}</span>,
    },
  ];
}

/** Phone layout: one card per order, nothing wider than the screen. */
function OrderCard({ storeId, order }: { storeId: string; order: DashboardOrderListItem }) {
  return (
    <li className="flex items-start">
      <OrderCheckbox id={order.id} label={`Select order ${order.orderId}`} />
      <Link
        href={storeHref(storeId, `/orders/${order.id}`)}
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-muted/40"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-mono text-sm font-medium">{order.orderId}</span>
          <OrderStatusBadge status={order.status} className="shrink-0" />
        </span>
        <span className="min-w-0 break-words text-sm">
          {order.customerName ?? "—"}
          {order.city ? <span className="text-muted-foreground"> · {order.city}</span> : null}
        </span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {order.paymentMethod ? PAYMENT_METHOD_LABEL[order.paymentMethod] : "—"}
          <PaymentStatusBadge status={order.paymentStatus} />
        </span>
        <ConfirmationBadge status={order.confirmationStatus} />
        <RiskFlagChips flags={order.riskFlags} />
        <span className="flex items-center justify-between gap-2 text-sm">
          <span className="tabular-nums font-medium">{money(order.total)}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{formatDate(order.createdAt)}</span>
        </span>
      </Link>
    </li>
  );
}

function StatusTabs({ storeId, filters, list }: { storeId: string; filters: OrderFilters; list: DashboardOrderListResponse }) {
  const tabs: Array<{ value: string; label: string; count: number }> = [
    { value: "", label: "All", count: list.counts.all },
    ...STATUS_TABS.map((status) => ({ value: status, label: ORDER_STATUS_LABEL[status], count: list.counts[status] })),
  ];
  if (list.counts.returned > 0 || filters.status === "returned") {
    tabs.push({ value: "returned", label: ORDER_STATUS_LABEL.returned, count: list.counts.returned });
  }
  return (
    <nav aria-label="Order status" className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => {
        const active = filters.status === tab.value && filters.confirmation === "";
        return (
          <Link
            key={tab.value || "all"}
            href={ordersHref(storeId, { ...filters, status: tab.value, confirmation: "", page: 1 })}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground md:min-h-8"
                : "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted md:min-h-8"
            }
          >
            {tab.label}
            <span className="tabular-nums opacity-70">{tab.count}</span>
          </Link>
        );
      })}
      {/* Sprint 5 EP-11.US01: the orders waiting for a confirmation call, whatever their status. Kept out of the status counts. */}
      {(list.unconfirmedCount ?? 0) > 0 || filters.confirmation === "unconfirmed" ? (
        <Link
          href={ordersHref(storeId, { ...filters, status: "", confirmation: filters.confirmation === "unconfirmed" ? "" : "unconfirmed", page: 1 })}
          aria-current={filters.confirmation === "unconfirmed" ? "page" : undefined}
          className={
            filters.confirmation === "unconfirmed"
              ? "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-warning px-3 py-1 text-xs font-medium text-warning-foreground md:min-h-8"
              : "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-warning/60 bg-warning/10 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-warning/20 md:min-h-8"
          }
        >
          Needs confirmation
          <span className="tabular-nums opacity-70">{list.unconfirmedCount ?? 0}</span>
        </Link>
      ) : null}
    </nav>
  );
}

/** Sprint 15 phase 5 (C3): every filter in force, each removable on its own. The status is not repeated here when its tab already shows it. */
function ActiveFilters({ storeId, filters }: { storeId: string; filters: OrderFilters }) {
  const chips: Array<{ key: string; label: string; without: Partial<OrderFilters> }> = [];
  if (filters.q) chips.push({ key: "q", label: `Search: ${filters.q}`, without: { q: "" } });
  if (filters.from) chips.push({ key: "from", label: `From ${formatDate(filters.from)}`, without: { from: "" } });
  if (filters.to) chips.push({ key: "to", label: `To ${formatDate(filters.to)}`, without: { to: "" } });
  if (filters.channel) chips.push({ key: "channel", label: CHANNEL_LABEL[filters.channel], without: { channel: "" } });
  if (filters.status) chips.push({ key: "status", label: ORDER_STATUS_LABEL[filters.status], without: { status: "" } });
  if (filters.confirmation) chips.push({ key: "confirmation", label: "Needs confirmation", without: { confirmation: "" } });
  if (chips.length === 0) return null;
  return (
    <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 text-xs">
      {chips.map((chip) => (
        <li key={chip.key} data-filter={chip.key}>
          <Link
            href={ordersHref(storeId, { ...filters, ...chip.without, page: 1 })}
            aria-label={`Remove filter: ${chip.label}`}
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-border bg-muted px-3 font-medium break-all transition-colors hover:bg-muted/60 md:min-h-7"
          >
            {chip.label}
            <X className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
      <li>
        <Link href={storeHref(storeId, "/orders")} className="inline-flex min-h-11 items-center px-2 font-medium text-primary-ink underline-offset-4 hover:underline md:min-h-7">
          Clear all
        </Link>
      </li>
    </ul>
  );
}

function OrdersLoading() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading orders">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl" />
      ))}
    </div>
  );
}

/** Tabs, list and pager. Rendered inside a Suspense boundary keyed on the filters, so a change shows the loading state. */
async function OrdersResults({ storeId, token, filters }: { storeId: string; token: string; filters: OrderFilters }) {
  const list = await fetchOrders(token, storeId, filters);

  if (list === null) {
    return (
      <div className="flex flex-col items-center gap-3">
        <ErrorState message="Could not load your orders." className="w-full" />
        {/* A full reload of the same URL is the retry: the list is rendered on the server. */}
        <Button variant="clay-soft" className={FIELD} render={<a href={ordersHref(storeId, filters)} />}>Try again</Button>
      </div>
    );
  }

  const searching = filters.q !== "" || filters.from !== "" || filters.to !== "" || filters.channel !== "";
  const noOrdersAtAll = list.counts.all === 0 && !searching;
  const pageHref = (page: number): string => ordersHref(storeId, { ...filters, page });

  return (
    <div className="flex flex-col gap-4">
      <StatusTabs storeId={storeId} filters={filters} list={list} />

      {noOrdersAtAll ? (
        <EmptyState
          headingLevel={2}
          title="No orders yet"
          description="Your orders will appear here once customers start buying."
          icon={<ShoppingCart className="size-7" strokeWidth={1.5} />}
        />
      ) : list.docs.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="No matching orders"
          description="No order matches these filters. Remove one above, or clear them all."
          action={<Button variant="clay-soft" className={FIELD} render={<Link href={storeHref(storeId, "/orders")} />}>Clear filters</Button>}
        />
      ) : (
        // Keyed on the filters and page, so changing either starts with nothing selected.
        <OrderSelectionProvider key={queryOf(filters)} storeId={storeId}>
          <div className="sm:hidden">
            <SelectPageCheckbox ids={list.docs.map((order) => order.id)} showText />
          </div>
          <ul className="flex flex-col gap-3 sm:hidden">
            {list.docs.map((order) => (
              <OrderCard key={order.id} storeId={storeId} order={order} />
            ))}
          </ul>
          <div className="hidden sm:block">
            <DataTable data={list.docs} columns={buildOrderColumns(storeId, list.docs.map((order) => order.id))} keyExtractor={(o) => o.id} />
          </div>
          <OrderSelectionBar />
        </OrderSelectionProvider>
      )}

      {list.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            Page {list.page} of {list.totalPages}
          </span>
          <div className="flex gap-2">
            {list.hasPrevPage ? <Button variant="clay-soft" className={FIELD} render={<Link href={pageHref(list.page - 1)} />}>Previous</Button> : null}
            {list.hasNextPage ? <Button variant="clay-soft" className={FIELD} render={<Link href={pageHref(list.page + 1)} />}>Next</Button> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default async function DashboardOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { storeId } = await params;
  const resolved = await resolveStorePage(storeId);
  if (!resolved.ok) return resolved.view;
  const { token } = resolved.ctx;

  const filters = readFilters(await searchParams);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="Orders">
        {/* S8-B7: the report takes the status and the dates of this list; a search and the confirmation tab are not part of it. */}
        <SalesExportButton filters={{ status: filters.status, from: filters.from, to: filters.to }} note="Uses the status and dates above, not the search or the channel." />
      </PageHeader>

      {/* A plain GET form: Enter or the button submits, and the filters land in the URL. The tab is kept, the page resets. */}
      {/* On a phone: the search across the screen, the two dates side by side, then the channel and the button.
          Keyed on the filters: removing a chip is an in-app navigation, and the fields must show what is in force, not what was typed before. */}
      <form key={`form:${queryOf(filters)}`} className="grid grid-cols-2 items-end gap-2 md:flex md:flex-wrap" role="search">
        {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
        {filters.confirmation ? <input type="hidden" name="confirmation" value={filters.confirmation} /> : null}
        <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs text-muted-foreground md:w-64">
          Search
          <Input
            name="q"
            defaultValue={filters.q}
            maxLength={SEARCH_MAX_LENGTH}
            placeholder="Order number, phone or name"
            aria-label="Search orders by order number, phone or customer name"
            className={FIELD}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
          From
          <Input type="date" name="from" defaultValue={filters.from} max={filters.to || undefined} className={`${FIELD} md:w-40`} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
          To
          <Input type="date" name="to" defaultValue={filters.to} min={filters.from || undefined} className={`${FIELD} md:w-40`} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
          Channel
          <select name="channel" defaultValue={filters.channel} className={`${FIELD} w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:w-40`}>
            <option value="">All channels</option>
            {Object.entries(CHANNEL_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="clay-soft" className={FIELD}>Search</Button>
      </form>

      <ActiveFilters storeId={storeId} filters={filters} />

      <Suspense key={queryOf(filters)} fallback={<OrdersLoading />}>
        <OrdersResults storeId={storeId} token={token} filters={filters} />
      </Suspense>
    </div>
  );
}
