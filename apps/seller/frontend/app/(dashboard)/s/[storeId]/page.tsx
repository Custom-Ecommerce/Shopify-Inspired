import type { DashboardOrderListResponse, Order as PayloadOrderDoc } from "@markaz/contracts";
import type { ListEnvelope as PayloadFindResponse } from "@markaz/api-compat";
import type { StoreReadiness } from "@markaz/contracts/store-settings";
import Link from "next/link";
import { CalendarDays, DollarSign, Plus, ShoppingCart, Store } from "lucide-react";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";
import { PlanBanner } from "@/components/dashboard/PlanBanner";
import { FirstSteps } from "@/components/dashboard/home/FirstSteps";
import { NeedsAttention } from "@/components/dashboard/home/NeedsAttention";
import { ShareStoreButton } from "@/components/dashboard/home/ShareStoreButton";
import { resolveStorePage } from "@/lib/resolve-store-page";
import { storeHref } from "@/lib/store-routes";
import { storeUrl } from "@/lib/store-url";
import { canUse, roleCan, roleSeesMenu } from "@/lib/role-access";
import { formatDate, formatRs, pakistanToday } from "@/lib/format";
import { attentionItems, firstSteps } from "@/lib/home-view";
import { readPlanUsage } from "@/lib/plan-usage";

import { Button } from "@/components/ui/button";
import { MetricTile } from "@/components/dashboard/shared/MetricTile";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { DataTable } from "@/components/dashboard/shared/DataTable";
import { OrderStatusBadge } from "@/components/dashboard/shared/StatusBadge";
import { ErrorState } from "@/components/dashboard/shared/ErrorState";
import type { ColumnDef } from "@/components/dashboard/shared/DataTable";
import { PageHeader } from "@/components/layout/PageContainer";

// ─────────────────────────────────────────────────────────────────────────────
// DATA. Everything is read on the server, so the page arrives complete and nothing moves after it. A read that fails is null: its figure or line is left
// out or says it is not available, and is never shown as zero.
// ─────────────────────────────────────────────────────────────────────────────

const PAYLOAD_API_URL = process.env.SELLER_BACKEND_API_URL || "http://localhost:4001";

/** One authenticated read for the active store; null when it cannot be had. */
async function read(token: string, storeId: string, path: string): Promise<unknown> {
  try {
    const res = await fetch(`${PAYLOAD_API_URL}${path}`, {
      headers: { Authorization: `JWT ${token}`, "x-store-id": storeId },
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as unknown) : null;
  } catch {
    return null;
  }
}

const asCount = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
const totalOf = (body: unknown): number | null => asCount((body as { totalDocs?: unknown } | null)?.totalDocs);

/** The order list's own answer: its counts by status and the orders waiting for a call. from and to are Pakistan days, as the orders page filters. */
async function orderCounts(token: string, storeId: string, range = ""): Promise<DashboardOrderListResponse | null> {
  const body = (await read(token, storeId, `/api/orders?limit=1${range}`)) as DashboardOrderListResponse | null;
  return body && typeof body.counts?.all === "number" ? body : null;
}

/** The money of the orders placed since `since` and delivered. Null rather than a part sum when there are more than one read holds. */
async function deliveredSales(token: string, storeId: string, since: string): Promise<number | null> {
  const where = encodeURIComponent(
    JSON.stringify({ and: [{ store: { equals: storeId } }, { status: { equals: "delivered" } }, { createdAt: { greater_than_equal: since } }] })
  );
  const data = (await read(token, storeId, `/api/orders?where=${where}&limit=1000&depth=0`)) as PayloadFindResponse<PayloadOrderDoc> | null;
  if (!data || !Array.isArray(data.docs) || data.totalDocs > data.docs.length) return null;
  return data.docs.reduce((sum, order) => sum + (order.total ?? 0), 0);
}

async function recentOrders(token: string, storeId: string): Promise<PayloadOrderDoc[] | null> {
  const where = encodeURIComponent(JSON.stringify({ store: { equals: storeId } }));
  const data = (await read(token, storeId, `/api/orders?where=${where}&limit=8&sort=-createdAt&depth=0`)) as PayloadFindResponse<PayloadOrderDoc> | null;
  return data && Array.isArray(data.docs) ? data.docs : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// RECENT ORDERS COLUMNS (defined outside component — server component safe)
// ─────────────────────────────────────────────────────────────────────────────

function buildRecentOrderColumns(storeId: string): ColumnDef<PayloadOrderDoc>[] {
  return [
  {
    header: "Order",
    render: (o) => (
      <Link
        href={storeHref(storeId, `/orders/${o.id}`)}
        className="flex min-h-11 flex-col justify-center underline-offset-4 hover:underline sm:min-h-0"
      >
        <span className="font-mono text-xs">{o.orderId}</span>
        {/* On a phone the customer sits under the number: six columns pushed the total off the screen. */}
        <span className="block max-w-[8rem] truncate text-xs text-muted-foreground sm:hidden">{o.customerName}</span>
      </Link>
    ),
  },
  { header: "Customer", accessorKey: "customerName", className: "hidden sm:table-cell" },
  { header: "City", accessorKey: "city", className: "hidden sm:table-cell" },
  {
    header: "Total",
    render: (o) => (
      <span className="tabular-nums">{typeof o.total === "number" ? formatRs(o.total) : "—"}</span>
    ),
    className: "text-right",
  },
  {
    header: "Status",
    render: (o) => <OrderStatusBadge status={o.status ?? "unknown"} />,
  },
  {
    header: "Date",
    render: (o) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {formatDate(o.createdAt)}
      </span>
    ),
    className: "hidden sm:table-cell",
  },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default async function DashboardOverviewPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  // The store comes from the URL — never from `user`.
  const { storeId } = await params;
  const resolved = await resolveStorePage(storeId);
  if (!resolved.ok) return resolved.view;
  const { token, user, store } = resolved.ctx;
  const role = store.role;
  const live = store.status === "active";

  const today = pakistanToday(new Date());
  const monthStart = today.slice(0, 8) + "01";
  const monthName = new Date(`${today}T00:00:00Z`).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });

  const seesOrders = roleSeesMenu(role, "/orders");
  const seesMoney = canUse(role, "earnings");
  const skip = Promise.resolve(null);

  const [all, todays, months, sales, recent, lowStock, products, carts, messages, planBody, readinessBody] = await Promise.all([
    seesOrders ? orderCounts(token, storeId) : skip,
    seesOrders ? orderCounts(token, storeId, `&from=${today}&to=${today}`) : skip,
    seesOrders ? orderCounts(token, storeId, `&from=${monthStart}&to=${today}`) : skip,
    seesMoney ? deliveredSales(token, storeId, new Date(`${monthStart}T00:00:00+05:00`).toISOString()) : skip,
    seesOrders ? recentOrders(token, storeId) : skip,
    roleSeesMenu(role, "/inventory") ? read(token, storeId, "/api/products?limit=1&stock=low") : skip,
    roleSeesMenu(role, "/products") ? read(token, storeId, "/api/products?limit=1") : skip,
    roleSeesMenu(role, "/abandoned-carts") ? read(token, storeId, `/api/stores/${encodeURIComponent(storeId)}/abandoned-carts?status=open&limit=1`) : skip,
    roleSeesMenu(role, "/inbox") ? read(token, storeId, "/api/contactMessages?status=new&limit=1") : skip,
    canUse(role, "billing") ? read(token, storeId, `/api/stores/${encodeURIComponent(storeId)}/plan-usage`) : skip,
    !live && roleCan(role, "settings.read") ? read(token, storeId, `/api/stores/${encodeURIComponent(storeId)}/readiness`) : skip,
  ]);

  const plan = readPlanUsage(planBody);
  const readiness = readinessBody && Array.isArray((readinessBody as StoreReadiness).items) ? (readinessBody as StoreReadiness) : null;
  const items = attentionItems(
    role,
    {
      unconfirmed: asCount(all?.unconfirmedCount),
      pending: asCount(all?.counts.pending),
      confirmed: asCount(all?.counts.confirmed),
      processing: asCount(all?.counts.processing),
      lowStock: totalOf(lowStock),
      unreadMessages: totalOf(messages),
      openCarts: asCount((carts as { openCount?: unknown } | null)?.openCount),
    },
    plan,
  );
  const url = storeUrl(store.slug);
  const figure = (value: number | undefined): string => (value === undefined ? "Not available" : value.toLocaleString("en-US"));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* ── Header with the three everyday actions ─────────────────────── */}
      <PageHeader title={`Welcome back, ${user.name || "Seller"}`} description={store.name}>
        {roleCan(role, "products.write") ? (
          <Button className="min-h-11" render={<Link href={storeHref(storeId, "/products/new")} />}>
            <Plus className="size-4" aria-hidden="true" />
            Add product
          </Button>
        ) : null}
        {roleSeesMenu(role, "/pos") ? (
          <Button variant="clay-soft" className="min-h-11" render={<Link href={storeHref(storeId, "/pos")} />}>
            <Store className="size-4" aria-hidden="true" />
            New counter sale
          </Button>
        ) : null}
        {live ? <ShareStoreButton url={url} storeName={store.name} /> : null}
      </PageHeader>

      {/* ── What needs the seller, first. A new store that is not live yet has its setup card instead of an empty list. ── */}
      {items.length > 0 || readiness === null ? <NeedsAttention storeId={storeId} items={items} /> : null}
      <OnboardingChecklist initial={readiness} />

      {/* ── Today and this month ──────────────────────────────────────── */}
      {/*
        Sprint 15 phase 1: no trend chips. A comparison with an earlier period needs that period's figures, which this page does not fetch, so nothing is shown.
      */}
      {seesOrders ? (
        <section aria-label="Today and this month" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-6">
          <MetricTile
            label="Orders today"
            value={figure(todays?.counts.all)}
            icon={ShoppingCart}
            href={storeHref(storeId, `/orders?from=${today}&to=${today}`)}
          />
          <MetricTile
            label={`Orders in ${monthName}`}
            value={figure(months?.counts.all)}
            icon={CalendarDays}
            href={storeHref(storeId, `/orders?from=${monthStart}&to=${today}`)}
          />
          {/* S8-B4: money summaries are the owner's (earnings); the other roles do not see the tile. */}
          {canUse(store.role, "earnings") ? (
            <MetricTile
              label={`Delivered sales in ${monthName}`}
              value={sales === null ? "Not available" : formatRs(sales)}
              icon={DollarSign}
              coinVariant="brand"
              href={storeHref(storeId, "/earnings")}
              className="col-span-2 sm:col-span-1"
            />
          ) : null}
        </section>
      ) : null}

      {/* ── Recent orders, or the first steps of a store that has none ── */}
      {seesOrders ? (
        <SectionCard
          title="Recent orders"
          headerAction={
            <Link
              href={storeHref(storeId, "/orders")}
              className="inline-flex min-h-11 min-w-11 items-center justify-end text-xs font-medium text-primary-ink underline-offset-4 hover:underline"
            >
              View all
            </Link>
          }
          noPadding
        >
          {recent === null ? (
            <div className="px-5 py-5">
              <ErrorState message="Could not load your recent orders. Reload the page to try again." />
            </div>
          ) : recent.length === 0 ? (
            <FirstSteps
              storeId={storeId}
              steps={firstSteps({ role, productCount: totalOf(products), activeTheme: store.activeTheme, live })}
              url={url}
              storeName={store.name}
            />
          ) : (
            <DataTable
              data={recent}
              columns={buildRecentOrderColumns(storeId)}
              keyExtractor={(o) => o.id}
              className="rounded-none border-0 shadow-none"
            />
          )}
        </SectionCard>
      ) : null}

      {/* ── Sprint 6 EP-14: the plan and what is used of it ─────────────── */}
      <PlanBanner compact initial={plan} />
    </div>
  );
}
