"use client";

import Link from "next/link";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { useStoreHref } from "@/lib/dashboard-context";
import {
  STORE_ABOUT_TEXT_MAX,
  STORE_ABOUT_TITLE_MAX,
  STORE_FOOTER_NOTE_MAX,
  STORE_TAGLINE_MAX,
} from "@/lib/online-store-form";
import { THEME_ANNOUNCEMENT_MAX, THEME_HERO_CTA_LABEL_MAX, THEME_HERO_SUBTITLE_MAX, THEME_HERO_TITLE_MAX } from "@/lib/theme-config-form";
import { SellerText, Toggle, type DraftTabProps } from "./fields";
import { FeaturedProducts } from "./FeaturedProducts";
import { PictureField } from "./PictureField";

/** S11-B9b: the top of the home page, which sections it shows, and the featured products. */
export function HomeTab({ draft, change, changeLook, errors, storeName }: DraftTabProps & { storeName: string }) {
  const look = draft.look;
  return (
    <div className="grid gap-6">
      <SectionCard title="Top of your home page" description="The first thing a shopper sees.">
        <div className="grid gap-5">
          <PictureField
            label="Hero picture (wide)"
            alt={storeName + " home picture"}
            value={look.heroImage}
            onChange={(value) => changeLook({ heroImage: value })}
            error={errors["themeConfig.heroImage"]}
            empty="When empty: your store banner, and without one a plain colour with your store name."
          />
          <PictureField
            label="Hero picture for phones (optional)"
            shape="tall"
            alt={storeName + " home picture for phones"}
            value={draft.heroImageMobile}
            onChange={(value) => change({ heroImageMobile: value })}
            error={errors["themeConfig.heroImageMobile"]}
            empty="When empty: phones show the wide picture."
          />
          <SellerText id="os-hero-title" label="Title" max={THEME_HERO_TITLE_MAX} value={look.heroTitle} onChange={(value) => changeLook({ heroTitle: value })} error={errors["themeConfig.heroTitle"]} empty="your store name." />
          <SellerText id="os-hero-subtitle" label="Subtitle" max={THEME_HERO_SUBTITLE_MAX} value={look.heroSubtitle} onChange={(value) => changeLook({ heroSubtitle: value })} error={errors["themeConfig.heroSubtitle"]} empty="no subtitle line." />
          <div className="grid gap-4 sm:grid-cols-2">
            <SellerText id="os-cta-label" label="Button text" max={THEME_HERO_CTA_LABEL_MAX} value={look.heroCtaLabel} onChange={(value) => changeLook({ heroCtaLabel: value })} error={errors["themeConfig.heroCtaLabel"]} empty='the button says "Shop all".' />
            <SellerText id="os-cta-link" label="Button link" max={300} inputMode="url" autoCapitalize="none" spellCheck={false} value={look.heroCtaLink} onChange={(value) => changeLook({ heroCtaLink: value })} error={errors["themeConfig.heroCtaLink"]} empty="it opens all products. Use /collections/... or https://…" />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Sections of your home page" description="A section also hides by itself when it has nothing to show.">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Sections shown</legend>
          <Toggle id="os-show-categories" label="Shop by category" checked={look.showCategories} onChange={(value) => changeLook({ showCategories: value })} />
          <Toggle id="os-show-featured" label="Featured products" checked={look.showFeatured} onChange={(value) => changeLook({ showFeatured: value })} />
          <Toggle id="os-show-about" label="About your store" checked={draft.showAbout} onChange={(value) => change({ showAbout: value })} />
          <Toggle id="os-show-reviews" label="Reviews" checked={look.showReviews} onChange={(value) => changeLook({ showReviews: value })} />
          <Toggle id="os-show-blog" label="Blog" hint="Only matters when you have a published article." checked={look.showBlog} onChange={(value) => changeLook({ showBlog: value })} />
        </fieldset>
      </SectionCard>

      <FeaturedProducts />
    </div>
  );
}

/** S11-B9b: the store's short line, browser icon and About section. */
export function BrandTab({ draft, change, errors, storeName, description }: DraftTabProps & { storeName: string; description: string | null }) {
  const href = useStoreHref();
  return (
    <div className="grid gap-6">
      <SectionCard title="Brand">
        <div className="grid gap-5">
          <SellerText id="os-tagline" label="Tagline" max={STORE_TAGLINE_MAX} value={draft.tagline} onChange={(value) => change({ tagline: value })} error={errors["content.tagline"]} empty="no tagline line." />
          <PictureField label="Browser icon" shape="square" icon alt={storeName + " icon"} value={draft.favicon} onChange={(value) => change({ favicon: value })} error={errors["content.favicon"]} empty="When empty: your logo is used." />
          <p className="text-sm text-muted-foreground">
            Your logo, store name and description are in{" "}
            <Link href={href("/store?tab=profile")} className="font-medium underline">
              Store settings, Profile
            </Link>
            .
          </p>
        </div>
      </SectionCard>

      <SectionCard title="About your store" description="A short story on your home page.">
        <div className="grid gap-5">
          <Toggle id="os-about-on" label="Show the About section" checked={draft.showAbout} onChange={(value) => change({ showAbout: value })} />
          <SellerText id="os-about-title" label="About title" max={STORE_ABOUT_TITLE_MAX} value={draft.aboutTitle} onChange={(value) => change({ aboutTitle: value })} error={errors["content.aboutTitle"]} empty={'"About ' + storeName + '".'} />
          <SellerText
            id="os-about-text"
            label="About text"
            multiline
            max={STORE_ABOUT_TEXT_MAX}
            value={draft.aboutText}
            onChange={(value) => change({ aboutText: value })}
            error={errors["content.aboutText"]}
            empty={description ? "your store description is shown instead." : "the About section hides (you have no store description either)."}
          />
          {draft.aboutText.trim() === "" && description ? (
            <p dir="auto" className="rounded-lg border bg-muted/30 p-3 text-sm whitespace-pre-line">
              {description}
            </p>
          ) : null}
          <PictureField label="About picture" shape="tall" alt={"About " + storeName} value={draft.aboutImage} onChange={(value) => change({ aboutImage: value })} error={errors["content.aboutImage"]} empty="When empty: the words are shown without a picture." />
        </div>
      </SectionCard>
    </div>
  );
}

export interface FooterPage {
  id: string;
  title: string;
  status: string;
  showInFooter: boolean;
}

/** S11-B9b: the announcement bar, the footer note and which of the seller's pages the footer links to. */
export function FooterTab({ draft, change, changeLook, errors, pages }: DraftTabProps & { pages: FooterPage[] | null }) {
  const href = useStoreHref();
  const linked = pages?.filter((page) => page.showInFooter && page.status === "published") ?? [];
  return (
    <div className="grid gap-6">
      <SectionCard title="Announcement bar" description="A thin line at the very top of your store.">
        <div className="grid gap-4">
          <Toggle id="os-ann-on" label="Show the announcement bar" checked={draft.look.announcementEnabled} onChange={(value) => changeLook({ announcementEnabled: value })} />
          <SellerText
            id="os-ann-text"
            label="Announcement"
            max={THEME_ANNOUNCEMENT_MAX}
            disabled={!draft.look.announcementEnabled}
            value={draft.look.announcementText}
            onChange={(value) => changeLook({ announcementText: value })}
            error={errors["themeConfig.announcementText"]}
            empty="no message of yours; some themes still show your delivery facts, others hide the bar."
          />
        </div>
      </SectionCard>

      <SectionCard title="Footer" description="The bottom of every page.">
        <div className="grid gap-4">
          <SellerText id="os-footer-note" label="Footer note" max={STORE_FOOTER_NOTE_MAX} value={draft.footerNote} onChange={(value) => change({ footerNote: value })} error={errors["content.footerNote"]} empty="no extra line." />
          <div className="grid gap-2">
            <p className="text-sm font-medium">Pages linked in your footer</p>
            {pages === null ? (
              <p className="text-sm text-muted-foreground">Your pages could not be read. Open Pages to see them.</p>
            ) : linked.length === 0 ? (
              <p className="text-sm text-muted-foreground">No published page is linked yet, so the footer has no page links.</p>
            ) : (
              <ul className="list-disc ps-5 text-sm">
                {linked.map((page) => (
                  <li key={page.id} dir="auto">
                    {page.title}
                  </li>
                ))}
              </ul>
            )}
            <Link href={href("/pages")} className="inline-flex min-h-11 w-fit items-center text-sm font-medium underline">
              Edit pages
            </Link>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
