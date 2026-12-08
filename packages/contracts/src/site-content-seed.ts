import type { SiteContentOf, SiteSectionKey } from './site-content';

/**
 * Sprint 15 phase 3: the verified copy the marketing site had in code at the end of phase 1, as site content. It is used in two places and nowhere else:
 *   1. scripts/seed-site-content.mjs writes it into the database once (a section that already exists is never touched).
 *   2. The marketing site keeps it as its last resort (the bundled seed): when the backend is down and no copy was ever saved, the page still shows this.
 * Nothing new is written here: every line below was already on the site, checked against the code in phase 1. Where a sentence depends on the platform's card
 * switch (the FAQ answer about Cash on Delivery, the last step, the payments card) the row says `from: 'payments'` and the text comes from
 * apps/storefront/lib/marketing-payments.ts, so it is not typed here.
 * Not seeded, on purpose: the logo, the support email and the WhatsApp number (no real value exists yet), testimonials (none are approved), integrations
 * (none is listed), the hero picture (none exists yet: the site draws its own shapes), the legal documents (the old pages were placeholders: a legal page says "not published yet" until the owner publishes one), and theme pictures
 * (until a picture is uploaded a theme is shown by its name and description).
 */

export const SITE_SEED_VERSION = 1;

const t = (en: string): { en: string; ur: string } => ({ en, ur: '' });

export interface SeedOptions {
  /** The themes the marketing site shows today (the platform manifest's gallery themes that are finished), in order. */
  themeSlugs: readonly string[];
}

type Seed = { [K in SiteSectionKey]?: SiteContentOf<K> };

export function buildSeedSections(options: SeedOptions): Seed {
  return {
    settings: {
      brandName: 'Markazify',
      tagline: t(''),
      logo: null,
      supportEmail: '',
      whatsappNumber: '',
      supportHours: t(''),
      social: [],
    },
    hero: {
      badgeStrong: t('Built for Pakistan'),
      badgeDetail: t('Cash on Delivery, prices in PKR'),
      headline: t('Sell online in Pakistan with Cash on Delivery built in'),
      lead: t('Create your own online shop, take Cash on Delivery orders and follow each one to delivery.'),
      primaryCta: t('Start free'),
      secondaryCta: t('See the themes'),
      note: t('Free plan to start. Support in Urdu and English.'),
      trustPoints: [t('Cash on Delivery'), t('WhatsApp message to confirm orders'), t('Support in Urdu and English')],
      screenshot: null,
      dashboardTitle: t('In your seller dashboard'),
      dashboardItems: [
        { title: t('Products and categories'), detail: t('Prices in PKR, photos, stock') },
        { title: t('Orders'), detail: t('Status, courier and tracking, order slips') },
        { title: t('Cash on Delivery confirmation'), detail: t('A WhatsApp message to send, in English and Urdu') },
        { title: t('Customers and discounts'), detail: t('Customer list, discount codes') },
        { title: t('Returns and reviews'), detail: t('Return requests and product reviews') },
        { title: t('Analytics and earnings'), detail: t('Sales reports from your own orders') },
        { title: t('Store pages and blog'), detail: t('Your own pages and articles') },
        { title: t('Sell at the counter'), detail: t('A point-of-sale screen for shop sales') },
      ],
      closingTitle: t('Ready to start selling?'),
      closingLead: t('Set up your store from the dashboard, take Cash on Delivery orders, and get help in Urdu or English.'),
      closingCta: t('Start free'),
      closingNote: t('Free plan to start. Support in Urdu and English.'),
    },
    highlights: {
      eyebrow: t('Built for Pakistan'),
      title: t('Everything a Pakistani online store needs on day one'),
      lead: t('No foreign plugins or complicated workarounds. Confirm Cash on Delivery orders, follow each order to delivery, and sell to shoppers on their phones.'),
      rows: [
        {
          eyebrow: t('Cash on Delivery'),
          title: t('Confirm Cash on Delivery orders before you dispatch'),
          description: t(
            "Many shoppers in Pakistan pay when the parcel arrives, and some of those orders turn out not to be real. For each Cash on Delivery order, Markazify prepares the WhatsApp message for you in English and Urdu. You send it from your own WhatsApp, then note the customer's answer on the order.",
          ),
          bullets: [
            t('A ready-to-send WhatsApp message in English and Urdu'),
            t('You record the answer: confirmed, could not reach, or cancelled'),
            t('Risky orders are flagged (high value, repeat returns, new customer, flagged city) so you can check them first'),
          ],
          visual: 'cod-whatsapp',
        },
        {
          eyebrow: t('Orders & Delivery'),
          title: t('Follow every order from one list'),
          description: t(
            'See each order and where it stands. When you hand a parcel to a courier, add the courier name, tracking number and tracking link to the order, and print the order slip.',
          ),
          bullets: [
            t('Order status from Pending to Delivered, with Cancelled and Returned'),
            t('Courier name, tracking number and tracking link on each order'),
            t('Shoppers can look up their order, and get an email when it is dispatched if they gave one'),
          ],
          visual: 'order-flow',
        },
        {
          eyebrow: t('Mobile-First Storefronts'),
          title: t('Designed for shoppers on phones'),
          description: t(
            'Many shoppers open store links on their phones, from WhatsApp, Instagram, or TikTok. Markazify stores are laid out for small screens, with checkout on one simple screen.',
          ),
          bullets: [
            t('Clean product pages and thumb-friendly 44px buttons'),
            t('Checkout built for phone numbers and local city names'),
            t('Layouts designed for small phone screens, from 360px wide'),
          ],
          visual: 'mobile-store',
        },
      ],
    },
    steps: {
      eyebrow: t('How It Works'),
      title: t('From sign-up to your first order'),
      lead: t('Three steps from a new account to a store that takes orders.'),
      items: [
        { title: t('Sign up and set up'), description: t('Create your account and choose a theme. Then customize it to match your brand.'), descriptionFrom: 'text' },
        { title: t('Add your products'), description: t('Upload your products, set your prices, and organize your catalog with categories.'), descriptionFrom: 'text' },
        { title: t('Start receiving orders'), description: t(''), descriptionFrom: 'payments' },
      ],
    },
    features: {
      metaDescription: t(
        'Tools for Pakistani sellers: Cash on Delivery with WhatsApp messages to confirm orders, courier and tracking details on orders, and storefronts built for phones.',
      ),
      eyebrow: t('Features'),
      title: t('Tools for selling online in Pakistan'),
      lead: t('Cash on Delivery, order confirmation by WhatsApp, courier and tracking details and storefronts built for phones, in one place.'),
      items: [
        {
          title: t('Confirm Cash on Delivery orders'),
          description: t('Markazify prepares a WhatsApp message in English and Urdu for each Cash on Delivery order. You send it yourself and record whether the customer confirmed.'),
          descriptionFrom: 'text',
          detail: t('You send it from your own WhatsApp'),
          icon: 'message',
        },
        {
          title: t('Cash on Delivery and prices in rupees'),
          description: t(''),
          descriptionFrom: 'payments',
          detail: t('Prices shown in rupees (Rs)'),
          icon: 'banknote',
        },
        {
          title: t('Courier and tracking details'),
          description: t('Add the courier, tracking number and tracking link to an order when you dispatch it. Shoppers can look their order up.'),
          descriptionFrom: 'text',
          detail: t('Courier, tracking number and link on each order'),
          icon: 'truck',
        },
        {
          title: t('Built for phones'),
          description: t('Product pages and checkout are laid out for small screens, so shoppers arriving from WhatsApp, Instagram or TikTok can order easily.'),
          descriptionFrom: 'text',
          detail: t('Buttons sized for thumbs (44px)'),
          icon: 'phone',
        },
        {
          title: t('Products and orders'),
          description: t('Add products with prices in PKR, and follow your orders from one dashboard.'),
          descriptionFrom: 'text',
          detail: t('Prices in PKR, orders in one list'),
          icon: 'store',
        },
        {
          title: t('Subdomain or your own domain'),
          description: t(
            'Start on a free Markazify subdomain. Plans that include a custom domain let you connect your own, such as yourbrand.pk. The pricing page shows which plans do.',
          ),
          descriptionFrom: 'text',
          detail: t('Custom domain depends on the plan'),
          icon: 'globe',
        },
      ],
    },
    faq: {
      eyebrow: t('Questions?'),
      title: t('Frequently asked questions'),
      lead: t("Everything you need to know about the product and billing. Can't find your answer? Contact our team."),
      contactLabel: t('Contact support'),
      items: [
        {
          question: t('Do I need technical knowledge to set up Markazify?'),
          answer: t('No coding is needed. You create your store from the seller dashboard, choose a theme and add your products.'),
          answerFrom: 'text',
        },
        { question: t('How does Cash on Delivery work?'), answer: t(''), answerFrom: 'payments' },
        {
          question: t('Can I use my own custom domain?'),
          answer: t('Yes, on plans that include a custom domain you can connect your own, such as yourbrand.pk. The pricing page shows which plans include it.'),
          answerFrom: 'text',
        },
        {
          question: t('What does it cost?'),
          answer: t('The plan prices are on the pricing page, in PKR. Ask our team through the contact page if you want to know about any other charges before you start.'),
          answerFrom: 'text',
        },
      ],
    },
    support: {
      eyebrow: t('Support'),
      title: t('Questions? Talk to us'),
      lead: t('Have a question about setting up your store? Send us a message through the contact form.'),
      cards: [
        {
          title: t('Support in Urdu and English'),
          description: t('Ask us about setting up your store, your orders and Cash on Delivery. You can write to us in Urdu or English.'),
        },
      ],
      buttonLabel: t('Talk to our team'),
      contactMetaDescription: t('Send Markazify a message about selling online, Cash on Delivery or your store. Write to us in Urdu or English.'),
      contactTitle: t('Contact us'),
      contactLead: t('Ask about selling online, Cash on Delivery or your store. Fill in the form below and send us your message.'),
    },
    about: {
      metaDescription: t('About Markazify, an online store platform for sellers in Pakistan: Cash on Delivery, WhatsApp messages to confirm orders, and prices in rupees.'),
      title: t('About Markazify'),
      lead: t('Markazify helps sellers in Pakistan open an online store with Cash on Delivery and order tools built in.'),
      paragraphs: [
        t('Our goal is simple: give sellers a store that looks good on a phone, and the tools to take orders, so they can focus on their brand and their customers.'),
        t('Markazify is built around how people shop in Pakistan. That means Cash on Delivery, a WhatsApp message you can send to confirm an order, and prices in rupees.'),
      ],
    },
    footer: {
      groups: [
        {
          title: t('Product'),
          links: [
            { label: t('Pricing'), href: '/pricing' },
            { label: t('Themes'), href: '/themes' },
            { label: t('How it works'), href: '/#how-it-works' },
          ],
        },
        {
          title: t('Features'),
          links: [
            { label: t('Features'), href: '/features' },
            { label: t('Cash on Delivery'), href: '/#features' },
            { label: t('Orders & Delivery'), href: '/#features' },
          ],
        },
        { title: t('Company'), links: [{ label: t('About Us'), href: '/about' }] },
        {
          title: t('Resources'),
          links: [
            { label: t('FAQ'), href: '/#faq' },
            { label: t('Help from our team'), href: '/#support' },
          ],
        },
        { title: t('Support'), links: [{ label: t('Contact'), href: '/contact' }] },
      ],
      rightsText: t('All rights reserved.'),
    },
    themes: {
      metaDescription: t('Choose a theme for your Markazify store. Every theme is on every plan, so pick the one that fits your brand.'),
      eyebrow: t('Themes'),
      title: t('Themes for your brand'),
      lead: t('Every theme is on every plan, the Free plan too. Pick the one that fits your brand.'),
      pageTitle: t('Themes for your brand'),
      pageLead: t('Every theme is on every plan, the Free plan too. Pick the one that fits your brand and what you sell.'),
      exampleLabel: t('Example store'),
      items: options.themeSlugs.map((slug) => ({ slug, image: null })),
    },
  };
}
