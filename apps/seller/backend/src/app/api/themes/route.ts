import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import * as themesNs from '@markaz/platform-kit/themes';
import { authenticate } from '@/lib/auth';
import { unwrapCjs } from '@/lib/cjs';
import { handleRouteError } from '@/lib/http';
import { previewImageUrl } from '@/lib/theme-preview';

const themes: typeof themesNs = unwrapCjs(themesNs);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/themes (Sprint 4 EP-04.US04, Sprint 7 D-115): the themes a seller may choose, from the one platform manifest
 * (@markaz/platform-kit/themes, listSellerThemes: installed, available and not hidden). previewImage (CO-81) is the theme's
 * static preview image, or null when it has none. S11-B1 (owner decision 2026-11-28): every theme is on every plan, so nothing is premium or locked.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await authenticate(request);
    // Every listed theme is connected (S11-B9d1). `connected` stays in the answer: the portal reads it.
    const list = themes.listSellerThemes().map((entry) => ({
      slug: entry.slug,
      connected: true,
      bestFor: entry.bestFor ?? null,
      name: entry.label,
      tier: entry.tier,
      previewImage: previewImageUrl(entry.previewImage, process.env.STOREFRONT_URL),
      isDefaultForNewStores: entry.slug === themes.NEW_STORE_THEME_SLUG,
      supportsCardCheckout: themes.themeSupportsCardCheckout(entry.slug),
    }));
    return NextResponse.json({ themes: list }, { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch (err) {
    return handleRouteError(err);
  }
}
