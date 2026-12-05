import Link from "next/link";
import { storePaths, type CategoryVM } from "@markaz/storefront-data";
import { cn } from "../../lib/cn";
import { Picture } from "../picture";
import { SectionHead } from "../states";

/**
 * Shop by category, editorial: the seller's first category (their own order) is the large tile, with its description; the others sit beside it. Shows one,
 * two, three or five tiles, never a grid with a hole.
 */
export function CategoryShowcase({ categories }: { categories: CategoryVM[] }) {
  const count = categories.length >= 5 ? 5 : Math.min(categories.length, 3);
  const shown = categories.slice(0, count);
  if (shown.length === 0) return null;
  const grid = count === 5 ? "lg:grid-cols-4" : count === 3 ? "lg:grid-cols-3" : count === 2 ? "lg:grid-cols-2" : "lg:grid-cols-1";
  return (
    <section aria-label="Shop by category" className="m-wrap m-section">
      <SectionHead title="Shop by category" href={storePaths.collections} />
      <ul className={cn("grid grid-cols-2 gap-3 lg:gap-4", grid)}>
        {shown.map((category, index) => {
          const lead = index === 0;
          const split = lead && count >= 3;
          return (
            <li key={category.id} className={cn("min-w-0", lead && count !== 2 && "col-span-2", split && "lg:row-span-2", count === 1 && "lg:col-span-1")}>
              <Link href={category.href} className="group relative block h-full overflow-hidden">
                <Picture
                  image={category.image}
                  label={category.name}
                  sizes={lead ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                  ratio={count === 1 ? "aspect-[4/5] md:aspect-[2/1]" : split ? "aspect-[4/5] md:aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-full" : "aspect-[4/5]"}
                  imgClassName={cn("transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.04]", split && "md:max-lg:object-[50%_28%]")}
                />
                <span className={cn("absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3 md:p-5", lead && "md:p-8", category.image ? "bg-linear-to-t from-media-scrim to-transparent pt-20 text-on-media" : "bg-background/90 text-foreground")}>
                  <h3 dir="auto" className={cn(lead ? "text-h2" : "text-h3")}>
                    {category.name}
                  </h3>
                  {lead && category.description ? (
                    <span dir="auto" className="line-clamp-2 max-w-md text-small">
                      {category.description}
                    </span>
                  ) : null}
                  <span className="text-caption font-semibold">
                    {category.productCount} {category.productCount === 1 ? "product" : "products"}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
