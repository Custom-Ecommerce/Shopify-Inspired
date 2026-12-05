"use client";

import React, { createContext, useContext, useMemo } from 'react';

import type { StoreVM } from '@markaz/storefront-data';

export interface TenantSnapshot {
  tenantKind: 'tenant' | 'demo' | 'custom';
  storeId: string;
  slug: string;
  internalHandle: string;
  storeName: string;
  storeStatus: 'active' | 'pending' | 'suspended' | 'archived';
  checkoutEnabled: boolean;
  noindex: boolean;
  effectiveTheme: {
    slug: string;
    source: 'store' | 'default' | 'demo';
    fallbackReason?: string;
  };
  commerce: {
    currency: string;
    locale: string;
    codEnabled: boolean;
    cardEnabled: boolean;
    deliveryRate: number;
    /** The seller's free-delivery limit in rupees, or null: the store offers none. */
    freeDeliveryThreshold: number | null;
    whatsappNumber?: string | null;
    /** Sprint 4 SB-5: the seller's delivery time text. */
    deliveryEstimate?: string | null;
    /** S11-B9d1: the seller's return window in days; null when none. */
    returnWindowDays?: number | null;
  };
  /** S11-B9d1 (D-130): the seller's theme-independent words and pictures. */
  content?: {
    tagline: string | null;
    aboutTitle: string | null;
    aboutText: string | null;
    aboutImageUrl: string | null;
    openingHours: string | null;
    footerNote: string | null;
  } | null;
  /** Sprint 4 SB-5: the store's public profile and social links (settings). */
  profile?: {
    description: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
    address: string | null;
    city: string | null;
  };
  social?: { facebook: string | null; instagram: string | null; tiktok: string | null; whatsapp: string | null };
  branding: {
    logoUrl?: string | null;
    bannerUrl?: string | null;
    announcementText?: string | null;
    socialProofEnabled: boolean;
  };
  /** Sprint 7 (S7-B7): the validated theme config (defaults filled in), or null for a demo. */
  themeConfig?: StoreVM['themeConfig'];
}

const TenantContext = createContext<TenantSnapshot | undefined>(undefined);

export function TenantProvider({
  value,
  children,
}: {
  value: TenantSnapshot;
  children: React.ReactNode;
}) {
  // The snapshot is built once per request by the tenant layout, so its identity
  // is already stable; keying the memo on the object itself keeps lint exact.
  const memoizedValue = useMemo(() => value, [value]);

  return (
    <TenantContext.Provider value={memoizedValue}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant(): TenantSnapshot {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}
