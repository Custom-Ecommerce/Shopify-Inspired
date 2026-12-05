"use client";

import type { ContentPageProps } from "@markaz/storefront-data";
import { CollectionHeader } from "../components/collection/CollectionHeader";
import { ContactDetails } from "../components/content/ContactDetails";
import { ContactForm } from "../components/content/ContactForm";
import { ContentBody } from "../components/content/ContentBody";
import { StilettoFooter, StilettoHeader } from "./shell";

/**
 * A static page of the store (about, contact, shipping, returns, privacy, or one the seller wrote). Sprint 7 (S7-B3): the store's own page arrives as the
 * SAFE TREE (`content`) and is rendered as React nodes; default copy (a store with no page of that name) arrives as plain `body` text. Built from the theme's
 * own header, footer and type styles.
 */
export function ContentPage({ title, body, content, slug, imageUrl }: ContentPageProps) {
  return (
    <div className="min-h-screen bg-[var(--featured-bg)]">
      <StilettoHeader />

      <main className="relative">
        <CollectionHeader title={title} />
        <div className="py-12 md:py-16 px-4 md:px-12 max-w-3xl mx-auto w-full" data-source="live" data-source-note="The store's own page, About or contacts.">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {imageUrl ? <img src={imageUrl} alt="" width={1200} height={800} className="mb-8 aspect-[3/2] w-full rounded-lg object-cover" /> : null}
          {content ? <ContentBody tree={content} /> : body ? <p dir="auto" className="whitespace-pre-line font-sans text-[15px] md:text-[16px] leading-relaxed text-[var(--featured-text)] break-words">{body}</p> : null}
          {slug === "contact" ? (<div className="mt-10 flex flex-col gap-8"><ContactDetails /><ContactForm /></div>) : null}
        </div>
      </main>

      <StilettoFooter />
    </div>
  );
}
