import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Picture } from "./picture";

/*
 * Rang's one memorable piece, the dyed foot: a picture standing on a solid block of colour that carries its name. Text never sits on a photo under a shade.
 * Tiles take the four block colours in a fixed order, so a category keeps its colour wherever it is listed in the same order.
 */
export type Tone = 1 | 2 | 3 | 4;

export const TONES: Record<Tone, string> = { 1: "r-block-1", 2: "r-block-2", 3: "r-block-3", 4: "r-block-4" };

export const blockTone = (index: number): Tone => ((index % 4) + 1) as Tone;

export function Tile({ href, image, title, note, tone, ratio = "aspect-[3/4]", size = "large", sizes = "(min-width: 1024px) 25vw, 50vw", eager = false, fill = true, onClick, className }: {
  href: string;
  image: { url: string; alt: string } | null;
  title: string;
  note?: ReactNode;
  tone: Tone;
  ratio?: string;
  size?: "large" | "small";
  sizes?: string;
  eager?: boolean;
  /** False when something sits under the tile in the same cell. */
  fill?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link href={href} onClick={onClick} data-block={tone} className={cn("group flex min-w-0 flex-col overflow-hidden rounded-panel", fill && "h-full", TONES[tone], className)}>
      {image ? (
        <Picture image={image} label={title} ratio={ratio} sizes={sizes} eager={eager} className="rounded-none" imgClassName="transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.04]" />
      ) : (
        // No picture: the block itself, in the same proportions, so a row stays level.
        <span aria-hidden className={cn("block", ratio)} />
      )}
      <span className={cn("flex min-h-14 flex-col justify-center", size === "large" ? "px-4 py-3 md:px-5 md:py-4" : "px-3 py-2")}>
        <span dir="auto" className={cn("line-clamp-2 font-heading font-bold break-words", size === "large" ? "text-h3" : "text-body")}>
          {title}
        </span>
        {note ? <span className="text-caption">{note}</span> : null}
      </span>
    </Link>
  );
}
