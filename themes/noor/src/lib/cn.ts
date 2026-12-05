import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type scale's names must be declared, or tailwind-merge would read "text-small" as a colour and drop the real colour beside it.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["display", "h1", "h2", "h3", "h4", "body", "small", "caption", "price", "price-lg", "button", "product", "statement", "wordmark", "numeral", "logo", "count", "reading", "field"] }] } },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
