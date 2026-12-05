"use client";

import type { HeroProps } from "../../types";
import { motion } from "framer-motion";
import Link from "next/link";
import { HERO_PHONE_MEDIA } from "@markaz/storefront-data";
import { Button } from "../../shared/components/primitives/button";
import { heroContentTransition } from "../../shared/lib/animations";

export function Hero({
  videoSrc,
  posterImage,
  title,
  titleText,
  imageSrc,
  imageSrcMobile,
  subHeading,
  buttonText,
  buttonLink,
  secondaryButtonText,
  secondaryButtonLink,
}: HeroProps) {
  // S11-B9d2: a store with no picture gets a bold black block with its own words, not a borrowed film.
  const plain = !imageSrc && !videoSrc;
  return (
    <section data-source="partial" data-source-note="The store's picture and words." data-section="hero" data-hero={plain ? "colour" : "media"} className={"relative w-full flex items-center overflow-hidden " + (plain ? "min-h-[560px] md:min-h-[680px] bg-[var(--surface-inverse)]" : "h-screen min-h-[700px]")}>
      {plain ? <span aria-hidden className="absolute inset-x-0 bottom-0 h-3 bg-primary md:h-4" /> : null}
      {/* Background picture or film */}
      <div className={plain ? "hidden" : "absolute inset-0 z-0 bg-[var(--hero-video-bg)]"}>
        {imageSrc ? (
          <picture>
            {imageSrcMobile ? <source media={HERO_PHONE_MEDIA} srcSet={imageSrcMobile} /> : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageSrc} alt="" className="w-full h-full object-cover opacity-90" />
          </picture>
        ) : videoSrc ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster={posterImage}
            className="w-full h-full object-cover opacity-90"
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        ) : null}
        <div className="absolute inset-0 bg-(--surface-inverse)/20" />
      </div>

      <div className="relative z-10 px-6 md:px-16 pt-[120px] pb-8 md:pb-12 max-w-container-max mx-auto w-full h-full flex flex-col md:flex-row">
        {/* Hero Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={heroContentTransition}
          viewport={{ once: true }}
          className="flex-1 flex flex-col justify-center items-center text-center md:items-start md:text-left w-full h-full"
        >
          {titleText ? (
            // A seller's title is plain text (S7-B7): a React text node, never markup.
            <h1 dir="auto" className={"max-w-full break-words font-heading leading-[1.05] tracking-[-0.01em] text-[var(--text-inverse)] mb-4 uppercase " + (plain ? "text-[64px] md:text-[128px] leading-[0.95]" : "text-[48px] md:text-[80px]")}>{titleText}</h1>
          ) : (
            <h1
              className="font-heading text-[48px] md:text-[80px] leading-[1.05] tracking-[-0.01em] text-[var(--text-inverse)] mb-4 uppercase"
              dangerouslySetInnerHTML={{ __html: title }}
            />
          )}

          {subHeading ? (
            <p dir="auto" className="font-sans text-[16px] md:text-[18px] text-(--text-inverse)/90 mb-8 font-normal tracking-wide break-words">
              {subHeading}
            </p>
          ) : null}

          <div className="flex flex-row md:flex-wrap justify-center md:justify-start gap-3 md:gap-4">
            {buttonText ? (
            <Button
              asChild
              className="relative overflow-hidden group bg-(--on-media-bg) text-(--on-media-fg) border-none rounded-lg md:rounded-xl px-5 py-5 md:px-8 md:py-7 text-[11px] md:text-[13px] uppercase tracking-[0.08em] md:tracking-[0.1em] font-bold w-fit hover:bg-(--on-media-bg)"
            >
              <Link href={buttonLink}>
                <span className="absolute inset-0 w-[150%] left-[-25%] bg-[var(--hero-cta-sweep)] translate-x-[-100%] -skew-x-12 group-hover:translate-x-0 transition-transform duration-500 ease-out z-0" />
                <span className="relative z-10 group-hover:text-(--on-media-fg) transition-colors duration-300">
                  {buttonText}
                </span>
              </Link>
            </Button>
            ) : null}

            {secondaryButtonText && secondaryButtonLink && (
              <Button
                asChild
                variant="outline"
                className="bg-transparent text-[var(--text-inverse)] border-[var(--text-inverse)] border hover:bg-(--on-media-bg)/10 hover:text-[var(--text-inverse)] rounded-lg md:rounded-xl px-5 py-5 md:px-8 md:py-7 text-[11px] md:text-[13px] uppercase tracking-[0.08em] md:tracking-[0.1em] font-bold transition-all duration-300 w-fit"
              >
                <Link href={secondaryButtonLink}>{secondaryButtonText}</Link>
              </Button>
            )}
          </div>
        </motion.div>

      </div>
    </section>
  );
}
