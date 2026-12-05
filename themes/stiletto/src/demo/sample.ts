import type { StilettoSample } from "../types/sample";

/*
 * Stiletto's sample sections, moved out of the live theme in S11-B9d2 (D-130). Only the Theme Lab imports this file (@markaz/theme-stiletto/demo). The remote
 * pictures and films, and every promise here, are the design's placeholders: they must never be reachable from the theme's entry point.
 */
export const stilettoSample: StilettoSample = {
  announcement: {
    messages: ["Free shipping on orders over Rs. 2500", "Welcome to Stiletto", "10% off your first order"],
    showArrows: true,
  },
  hero: {
    videoSrc: "https://res.cloudinary.com/b7s4tc12/video/upload/v1783783730/complete_adtypevideo_mzl2i4.mp4",
    posterImage: "https://res.cloudinary.com/b7s4tc12/video/upload/v1783783730/complete_adtypevideo_mzl2i4.jpg",
    title: "ELEVATED <br/> EVERYDAY ESSENTIALS",
    subHeading: "Pieces for every day, chosen with care.",
    buttonText: "SHOP NOW",
    secondaryButtonText: "EXPLORE COLLECTIONS",
  },
  marquee: ["CASH ON DELIVERY NATIONWIDE", "PREMIUM QUALITY APPAREL", "100% SECURE CHECKOUT", "DISCREET PACKAGING", "CASH ON DELIVERY NATIONWIDE", "PREMIUM QUALITY APPAREL"],
  philosophy: {
    heading: "Our Philosophy",
    title: "WE BELIEVE GOOD STYLE BEGINS WITH THE EVERYDAY. OUR PIECES COMBINE EASY COMFORT WITH TIMELESS CUTS TO MAKE YOU FEEL CONFIDENT EVERY SINGLE DAY.",
    buttonText: "MORE ABOUT US",
    buttonLink: "/pages/about",
  },
  videoStory: {
    videoSrc: "https://res.cloudinary.com/b7s4tc12/video/upload/v1784135558/upld_nh6jxb.mp4",
    title: "THE NEW STANDARD OF EVERYDAY COMFORT",
    buttonText: "OUR STORY",
    buttonLink: "/pages/about",
  },
  testimonials: {
    heading: "TESTIMONIALS",
    quotes: [
      { id: 1, text: "“ABSOLUTELY UNPARALLELED PRODUCTS AND SERVICE.”" },
      { id: 2, text: "“STILETTO HAS TRANSFORMED MY WARDROBE COMPLETELY.”" },
      { id: 3, text: "“THE QUALITY AND ATTENTION TO DETAIL ARE REMARKABLE.”" },
    ],
  },
  features: [
    { id: "f1", icon: "Truck", title: "EASY RETURNS", description: "Your exchange ships out as soon as you email us." },
    { id: "f2", icon: "Globe", title: "WORLDWIDE SHIPPING", description: "Receive your order around 3-5 days after shipment" },
    { id: "f3", icon: "Flower2", title: "ATELIER GRADE", description: "Made with love, using high-quality premium materials" },
    { id: "f4", icon: "ScrollText", title: "BUY NOW, PAY LATER", description: "Instalments with 0% interest and no extra charges through Shop Pay" },
  ],
  showcase: {
    label: "BEST SELLERS",
    title: "THE CURATED<br/>COLLECTION",
    subtitle: "Explore our most loved pieces, handpicked for you.",
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=1400",
    primaryBtnText: "SHOP ALL",
    primaryBtnLink: "/products",
  },
  footer: {
    newsletter: { heading: "SIGN UP AND SAVE ON YOUR FIRST ORDER", buttonText: "SUBSCRIBE" },
    social: [
      { platform: "facebook", href: "#" },
      { platform: "instagram", href: "#" },
      { platform: "twitter", href: "#" },
      { platform: "site", href: "#" },
    ],
  },
  shippingDetails: [
    "Fast nationwide delivery within 3-5 business days across Pakistan.",
    "Standard discreet packaging guaranteed for ultimate privacy.",
    "Returns accepted on damaged or defective items within 7 days of delivery.",
  ],
  feedbackImages: [
    "https://images.unsplash.com/photo-1568663521381-33b7c467fda0?w=700&auto=format&fit=crop&q=70",
    "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=70",
    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=70",
    "https://images.unsplash.com/photo-1591369822096-ffd140ec948f?auto=format&fit=crop&w=700&q=70",
  ],
};
