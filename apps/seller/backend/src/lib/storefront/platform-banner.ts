import * as contractsNs from '@markaz/contracts';
import { unwrapCjs } from '@/lib/cjs';
import { loadEffectivePlan, ownerOfStore } from '@/lib/plan';
import { PLATFORM_SETTINGS_GLOBAL_TYPE, PlatformSettingsModel } from '@/lib/services';

/**
 * S11-B9c (D-132): the platform's announcement bar as ONE store may show it. The banner is written by the admin backend into the platform settings
 * document, which both backends read (D-106). The switch, the dates and the audience are applied here; a storefront gets only what it draws.
 *
 * Fail closed: anything that cannot be read (the settings, the owner, the owner's plan) means no banner, never an error for the shopper.
 */

const contracts = unwrapCjs(contractsNs) as typeof contractsNs;

/** The database gives up after this long: a page never waits for an advert. */
const READ_MAX_MS = 1000;

async function storedBanner(): Promise<unknown> {
  const row = (await PlatformSettingsModel.findOne({ globalType: PLATFORM_SETTINGS_GLOBAL_TYPE } as never)
    .select('storefrontBanner')
    .maxTimeMS(READ_MAX_MS)
    .lean()) as unknown as { storefrontBanner?: unknown } | null;
  return row?.storefrontBanner;
}

export async function platformBannerForStore(storeId: string, now: Date = new Date()): Promise<contractsNs.PublicPlatformBanner | null> {
  try {
    const banner = contracts.readStoredPlatformBanner(await storedBanner());
    if (contracts.platformBannerState(banner, now) !== 'live') return null;
    if (banner.audience.mode === 'plans') {
      const ownerId = await ownerOfStore(storeId);
      const planKey = ownerId === null ? null : (await loadEffectivePlan(ownerId, now)).key;
      if (!contracts.platformBannerReaches(banner, planKey)) return null;
    }
    return contracts.publicPlatformBannerSchema.parse(contracts.toPublicPlatformBanner(banner));
  } catch (err) {
    console.error('[seller-backend] the platform banner could not be read', { storeId, message: err instanceof Error ? err.message : 'unknown' });
    return null;
  }
}
