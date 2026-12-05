export { toMoney } from "./domain/money";
// S11-B9d1: the seller's own words and pictures, read the same way by every theme.
export { HERO_PHONE_MEDIA, aboutOf, categoryBannerOf, heroPicturesOf, heroWordsOf, introOf, letterIconDataUrl } from "./domain/store-content";
export type { AboutContent, HeroPictures, HeroWords } from "./domain/store-content";
export { settingsPageOf, storePageLinks } from "./domain/store-pages";
export type { SettingsPage, StoreWords } from "./domain/store-pages";
export { STORE_TEMPORARY_PATH, STORE_TEMPORARY_RETRY_AFTER_SECONDS, safeReturnPath, storeLookupRedirect, storeTemporaryPageHtml, withShortRetry } from "./domain/store-lookup";
export type { StoreLookupResult } from "./domain/store-lookup";
// S11-B6b: the free-delivery bar's amounts, worked out here so a theme never does money arithmetic.
export { freeDeliveryProgress } from "./domain/free-delivery";
export type { FreeDeliveryProgress } from "./domain/free-delivery";
export type { Money } from "./domain/money";
export { MAX_LINE_QTY } from "./domain/cart";
export { ABANDONED_CART_CONSENT_LINE } from "./domain/abandoned-cart";
export { MAX_SEARCH_LENGTH, searchProductSummaries } from "./domain/search";
export { toProductCardVM } from "./view-models/product-card";
export type { ProductCardVM } from "./view-models/product-card";
export { initialSelection, toProductDetailVM, toVariantSelectionVM } from "./view-models/product-detail";
export type { ProductDetailVM, ProductVariantVM, ProductVideoVM, VariantBlock, VariantSelectionVM } from "./view-models/product-detail";
export { canFavourite } from "./domain/favourites";
export { resolveVariant, selectableOptions, toggleOption } from "./domain/variants";
export type { SelectableOption, SelectableState, SelectableValue, SelectedOptions } from "./domain/variants";
export { toCartVM } from "./view-models/cart";
export type { CartVM, CartLineVM } from "./view-models/cart";
export type { CatalogPageData } from "./view-models/catalog";
export { storePaths } from "./view-models/paths";
export { CONTACT_LIMITS, contactFailure, emptyContactForm, toContactInput, validateContactForm } from "./domain/contact";
export type { ContactFailure, ContactFieldErrors, ContactFormValues } from "./domain/contact";
export { PLATFORM_CONTACT_SCOPE, buildPlatformContactBody, platformContactAnswer } from "./domain/platform-contact";
export type { PlatformContactAnswer, PlatformContactBody, PlatformContactBuild } from "./domain/platform-contact";
export type { SubmitContactInput } from "./transport/types";
export { renderContentTree } from "./view-models/content-nodes";
export type { ContentClasses } from "./view-models/content-nodes";
export {
  articleDescription,
  articleTitle,
  buildStoreRobotsTxt,
  buildStoreSitemapXml,
  canonicalUrl,
  cleanOrigin,
  contentFooterLinks,
  formatPublishedDate,
  toArticleCardVM,
  toArticleVM,
  toContentPageVM,
} from "./domain/content";
export type { ArticleCardVM, ArticleVM, ContentPageVM, FooterLink } from "./domain/content";
export { canonicalStoreOrigin, feedOrigin } from "./domain/custom-domain";
export {
  STOREFRONT_THEME_CONFIG_DEFAULTS,
  THEME_ACCENT_PRESETS,
  THEME_APPEARANCE,
  THEME_COLOR_MODES,
  THEME_FONT_STACKS,
  resolveAccentPreset,
  resolveColorMode,
  storefrontThemeConfigOf,
  themeAppearanceOf,
  themeModeStyleSheet,
  themeStyleVars,
} from "./domain/theme-config";
export type { ResolvedColorMode, StorefrontThemeConfig, ThemeAccentPreset, ThemeAppearance, ThemeColorMode } from "./domain/theme-config";
export { THEME_COLOR_MODE_COOKIE, applyDrawnColorMode, colorModeCookie, colorModeExpression, colorModeStatement, drawnColorMode, readColorModeCookie } from "./domain/color-mode";
export type { StorefrontArticle, StorefrontArticleList, StorefrontArticleSummary, StorefrontPage, StorefrontPageLink, StorefrontPageLookup } from "./transport/content-types";
export { toCategoryVMs } from "./view-models/chrome";
export type { CategoryVM, StoreChromeVM } from "./view-models/chrome";
export { createMockTransport, mockProduct } from "./transport/mock";
export type { MockFixtures, MockProductInput } from "./transport/mock";
// Sprint 11 (S11-B3): the demo catalogue contract (the live wire schemas).
export { mockFixturesProblems, mockFixturesSchema } from "./transport/fixtures-schema";
export type { MockFixturesProblem } from "./transport/fixtures-schema";
export { validateCheckout } from "./domain/checkout";
export { CHECKOUT_DELIVERY_NOTE, CHECKOUT_TOTAL_UNKNOWN, checkoutDeliveryOf, quoteCityOf } from "./domain/checkout";
export type { CheckoutDelivery } from "./domain/checkout";
export { cartLineNotice, checkoutBlockReason, compareCartToQuote } from "./view-models/cart-quote";
export { DEFAULT_TAX_LABEL, taxLineLabel, toTaxLine } from "./view-models/tax-line";
// Sprint 11 (S11-B3, FIX NOW A): order confirmation words and money rows, pure and theme-neutral.
export { awaitingCardPayment, formatMoneyAmount, orderTotalRows, paymentSummary, whatHappensNext } from "./domain/order-confirmation";
export type { OrderMoney, OrderPaymentFacts, OrderTotalRow } from "./domain/order-confirmation";
export type { TaxLineInput, TaxLineVM, TaxMode } from "./view-models/tax-line";
export type { CartLineNotice, CartQuoteChanges } from "./view-models/cart-quote";
export type { CheckoutValues, CheckoutFieldErrors } from "./domain/checkout";
export type { ProductQuery, ProductListPage, ProductSort, StorefrontCategory, StorefrontProductDetail, StorefrontProductSummary } from "./transport/types";
// Re-exported so a theme that imports the hook from the package root works.
export { useCart } from "./client/use-cart";
export type {
  CartQuote,
  CartQuoteIssue,
  CartQuoteLine,
  OrderStatus,
  OrderTransport,
  PaymentMethod,
  StockStatus,
  StorefrontOrder,
  StorefrontOrderItem,
  StorefrontOrderTracking,
  StorefrontOrderTrackingDates,
  StorefrontReturnCreated,
  StorefrontReturnEligibility,
  StorefrontReturnableLine,
  ReturnReasonCode,
  StorefrontProductReviews,
  StorefrontReview,
  StorefrontReviewCreated,
  StorefrontReviewEligibility,
  SaveAbandonedCartInput,
  SubmitReviewInput,
  ReviewIneligibleReasonValue,
  StorefrontTransport,
  TransportKind,
} from "./transport/types";
export type { CartQuoteVM, CartQuoteLineVM } from "./view-models/cart-quote";
export type {
  StoreVM,
  NavLinkVM,
  NavVM,
  FooterVM,
  HomePageProps,
  CatalogPageProps,
  ProductPageProps,
  SearchPageProps,
  CartPageProps,
  CheckoutPageProps,
  OrderConfirmationPageProps,
  OrderTrackingPageProps,
  ContentPageProps,
  BlogPageProps,
  ArticlePageProps,
  NotFoundPageProps,
  UnavailablePageProps,
  CollectionsPageProps,
  CollectionPageProps,
  FeedbackPageProps,
  FavouritesPageProps,
} from "./view-models/pages";
// S11-B7: rules every theme shares (moved from Milli): browsing, home rows, picture swatches and the facts a theme may state about a store.
export { activeFilterCount, applyFilters, categoriesOf, isOnSale, matchProducts, NO_FILTERS, recommendFor, SORTS, sortProducts } from "./domain/browse";
export type { Filters, SortId } from "./domain/browse";
export { ARRIVALS, biggestDiscount, customerFavourites, FAVOURITES, newArrivals, onSaleProducts, quoteOf, reviewedProducts, unseenProducts } from "./domain/home-rows";
export { galleryFor, swatchPictures } from "./domain/swatches";
export { returnsLinkOf, storeFacts, whatsappHref } from "./domain/store-facts";
export type { StoreFact, StoreFactId, StoreFactOptions } from "./domain/store-facts";
/* @theme-integration-patch:root-index */
