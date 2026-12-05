import "./styles/milli.css";
import { defineTheme, defineThemeManifest, THEME_CONTRACT_VERSION } from "@markaz/storefront-theme-kit";
import { Layout } from "./layout";
import { CatalogPage, CollectionPage, CollectionsPage, HomePage, SearchPage } from "./pages/browse";
import { CartPage, CheckoutPage } from "./pages/cart-checkout";
import { ArticlePage, BlogPage, ContentPage } from "./pages/content";
import { FavouritesPage, FeedbackPage, NotFoundPage, UnavailablePage } from "./pages/more";
import { OrderConfirmationPage, OrderTrackingPage } from "./pages/orders";
import { ProductPage } from "./pages/product";

export const manifest = defineThemeManifest({
  slug: "milli",
  version: "0.1.0",
  contractVersion: THEME_CONTRACT_VERSION,
});

const theme = defineTheme({
  manifest,
  Layout,
  pages: {
    Home: HomePage,
    Catalog: CatalogPage,
    Product: ProductPage,
    Search: SearchPage,
    Cart: CartPage,
    Checkout: CheckoutPage,
    OrderConfirmation: OrderConfirmationPage,
    OrderTracking: OrderTrackingPage,
    Content: ContentPage,
    NotFound: NotFoundPage,
    Unavailable: UnavailablePage,
    Collections: CollectionsPage,
    Collection: CollectionPage,
    Feedback: FeedbackPage,
    Favourites: FavouritesPage,
    Blog: BlogPage,
    BlogPost: ArticlePage,
  },
  wantsChrome: true,
});

export default theme;
