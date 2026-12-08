import { Ban, CircleCheck, Clock, PackageCheck, PackageOpen, ThumbsUp, Truck, Undo2, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * StatusBadge: flat semantic status pill.
 *
 * Blueprint §5.2 rules:
 *  - 5 tones only (success / warning / info / destructive / neutral).
 *    Colour alone never carries meaning: every badge has its words, and an order or payment status has its own icon (the others a dot).
 *  - Anatomy: rounded-full pill, 8px dot, Poppins font-medium.
 *  - Background is tone/12% so it's a tint, NOT the tone colour itself
 *    (avoids contrast failures on amber/green text).
 *  - Text uses foreground colour, not the tone — the dot supplies the hue signal.
 *
 * Tone mapping follows blueprint §5.2 table exactly:
 *   success     active, verified, delivered, approved, settled, completed
 *   warning     pending, processing, requested
 *   info        shipped, draft, confirmed, dispatched
 *   destructive suspended, failed, cancelled, rejected
 *   neutral     unset, returned, refunded, unknown
 */

type StatusTone = "success" | "warning" | "info" | "destructive" | "neutral";

const STATUS_TONE_MAP: Record<string, StatusTone> = {
  // success
  active: "success",
  verified: "success",
  delivered: "success",
  approved: "success",
  settled: "success",
  completed: "success",
  published: "success",
  in_stock: "success",
  // S8-B5: a referral that earned its reward.
  rewarded: "success",
  // warning
  pending: "warning",
  processing: "warning",
  requested: "warning",
  low_stock: "warning",
  // info (blueprint §5.2: dispatched collapsed into info, see note)
  shipped: "info",
  draft: "info",
  confirmed: "info",
  dispatched: "info",
  // Sprint 5 EP-13: a return that came back, and one that was refunded.
  received: "info",
  // destructive
  suspended: "destructive",
  failed: "destructive",
  cancelled: "destructive",
  rejected: "destructive",
  out_of_stock: "destructive",
  // neutral
  unset: "neutral",
  returned: "neutral",
  refunded: "success",
  // order payment status (EP-02): COD still to collect, and collected
  unpaid: "warning",
  collected: "success",
  paid: "success",
};

/**
 * Order labels (EP-02). Kept in step with ORDER_STATUS_LABELS and ORDER_PAYMENT_STATUS_LABELS in @markaz/contracts;
 * the frontend imports contracts as types only, so the strings live here too.
 */
export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  unknown: "Unknown status",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: "Unpaid",
  collected: "Collected",
  paid: "Paid",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cod: "Cash on delivery",
  card: "Card",
};

/** Sprint 15 phase 5 (C3): the order and payment statuses are told apart by shape as well as by words and colour. */
const STATUS_ICON: Record<string, LucideIcon> = {
  pending: Clock,
  confirmed: ThumbsUp,
  processing: PackageOpen,
  dispatched: Truck,
  delivered: PackageCheck,
  cancelled: Ban,
  returned: Undo2,
  unpaid: Wallet,
  paid: CircleCheck,
  collected: CircleCheck,
};

/** Full static class strings so Tailwind can see them. */
const TONE_CLASSES: Record<StatusTone, { pill: string; dot: string }> = {
  success: {
    pill: "bg-success/12 text-foreground",
    dot: "bg-success",
  },
  warning: {
    pill: "bg-warning/12 text-foreground",
    dot: "bg-warning",
  },
  info: {
    pill: "bg-info/12 text-foreground",
    dot: "bg-info",
  },
  destructive: {
    pill: "bg-destructive/12 text-foreground",
    dot: "bg-destructive",
  },
  neutral: {
    pill: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

interface StatusBadgeProps {
  status: string;
  /** Text to show instead of the capitalised status, for statuses whose raw value is not readable (in_stock). */
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label: shownLabel, className }: StatusBadgeProps) {
  const normalized = status?.toLowerCase().trim() || "unknown";
  const tone: StatusTone = STATUS_TONE_MAP[normalized] ?? "neutral";
  const { pill, dot } = TONE_CLASSES[tone];
  const Icon = STATUS_ICON[normalized];

  // Capitalise first letter for display, preserve the rest as-is
  const label = shownLabel ?? (status ? status.charAt(0).toUpperCase() + status.slice(1) : "Unknown");

  return (
    <span
      className={cn(
        // Pill anatomy (blueprint §5.2)
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
        "text-xs font-medium",
        pill,
        className
      )}
    >
      {Icon ? (
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <span className={cn("size-2 shrink-0 rounded-full", dot)} aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

/** An order's status, with its human label. */
export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
  return <StatusBadge status={status} label={ORDER_STATUS_LABEL[status]} className={className} />;
}

/** An order's payment status: Unpaid or COD collected. */
export function PaymentStatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  return <StatusBadge status={status} label={label ?? PAYMENT_STATUS_LABEL[status]} className={className} />;
}
