import Link from "next/link";
import type { ReactNode } from "react";
import { srcSetOf } from "../lib/assets";
import { cn } from "../lib/cn";

/*
 * A collection as a tall picture with its name on it: Prestige's panel. The picture grows a little under the pointer; a shade keeps the words readable.
 * Without a picture the name stands on a plain tint, in the same proportions.
 */
export function Panel({ href, image, title, note, ratio = "aspect-[4/5]", sizes = "(min-width: 1024px) 25vw, 100vw", eager = false, onClick, className }: {
  href: string;
  image: { url: string; alt: string } | null;
  title: string;
  note?: ReactNode;
  ratio?: string;
  sizes?: string;
  eager?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link href={href} onClick={onClick} className={cn("group relative flex min-w-0 flex-col items-center justify-end overflow-hidden active:opacity-90", ratio, image ? "text-on-media" : "bg-surface text-foreground", className)}>
      {image ? (
        <>
          {/* Faces and the top of a garment matter more than its hem. */}
          <img src={image.url} srcSet={srcSetOf(image.url)} sizes={srcSetOf(image.url) ? sizes : undefined} alt="" width={800} height={1000} loading={eager ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover n-focus-top transition-transform duration-(--duration-picture) ease-out-soft group-hover:scale-[1.03]" />
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-[min(100%,16rem)] n-scrim-bottom" />
        </>
      ) : null}
      <span className="relative flex flex-col items-center gap-1 px-4 pb-8 text-center">
        <span dir="auto" className="line-clamp-2 font-heading text-h3 break-words">
          {title}
        </span>
        {note ? <span className="text-caption">{note}</span> : null}
        <span className="text-small underline underline-offset-4">Discover</span>
      </span>
    </Link>
  );
}

export const countOf = (count: number): string => count + (count === 1 ? " product" : " products");
