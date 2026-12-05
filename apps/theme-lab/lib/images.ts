/**
 * The lab's pictures: our own drawn goods as SVG data URIs (the theme kit's demoPicture). Local, no network, no file to download. A hue gives each product
 * its own colour; the label only picks the shape and the view and is never written into the SVG, so a name with < or & cannot break it.
 */
import { demoPicture, type DemoPictureRatio } from "@markaz/storefront-theme-kit";

export function placeholderImage(label: string, hue: number, ratio: DemoPictureRatio = "portrait", fill?: string): string {
  return demoPicture(label, hue, ratio, fill);
}
