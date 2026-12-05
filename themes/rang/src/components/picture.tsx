import { ImageOff } from "lucide-react";
import { srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";

/**
 * A picture in a box of fixed proportions (nothing jumps), softly rounded, with the intrinsic size set. Lazy unless `eager` (above the fold). `sizes` says
 * how wide it is drawn, so our two-width demo photos load the smaller one on a phone. No picture: a quiet backdrop with the name, never a broken icon.
 */
export function Picture({ image, label, ratio = "aspect-[3/4]", className, imgClassName, eager = false, sizes = "(min-width: 1024px) 25vw, 50vw" }: {
  image: { url: string; alt: string } | null | undefined;
  label: string;
  ratio?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  sizes?: string;
}) {
  return (
    <span className={cn("relative block overflow-hidden rounded-soft bg-media", ratio, className)}>
      {image ? (
        <img
          src={image.url}
          srcSet={srcSetOf(image.url)}
          sizes={srcSetOf(image.url) ? sizes : undefined}
          alt={image.alt || label}
          width={800}
          height={1067}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={cn("absolute inset-0 size-full object-cover", imgClassName)}
        />
      ) : (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-muted-foreground" role="img" aria-label={label + " (no picture)"}>
          <ImageOff aria-hidden className="size-6" />
          <span aria-hidden dir="auto" className="line-clamp-2 text-caption">
            {label}
          </span>
        </span>
      )}
    </span>
  );
}
