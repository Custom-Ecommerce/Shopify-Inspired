"use client";

import { PosCounter } from "@/components/pos/PosCounter";

/**
 * Sprint 10 (S10-B4, EP-34.US04): /s/:storeId/pos, the counter. The layout's RoleGate shows it only to roles with pos.sell (owner, manager, cashier); every
 * call is checked again by the server. The counter covers the dashboard (full screen) and has its own Exit POS.
 */
export default function PosPage() {
  return <PosCounter />;
}
