"use client";

import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";

export interface WatermarkBackgroundProps {
  logoUrl?: string;
  /** Shown when there is no logoUrl: a drawn mark (the theme demo's wordmark). */
  mark?: ReactNode;
  opacity?: string;
  size?: number;
  className?: string;
}

export function WatermarkBackground({
  logoUrl,
  mark,
  opacity,
  size = 520,
  className = "",
}: WatermarkBackgroundProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const showImage = Boolean(logoUrl) && !imageFailed;
  if (!showImage && !mark) return null;
  // A drawn mark is solid ink across the whole width, so it sits fainter than a picture.
  const fade = opacity ?? (showImage ? "opacity-[0.12]" : "opacity-[0.06]");

  return (
    <div
      data-source="partial" data-source-note="The store's logo when it has one; otherwise the theme logo." data-section="watermark" aria-hidden="true"
      className={`pointer-events-none fixed inset-0 flex items-center justify-center z-1000 overflow-hidden select-none ${fade} ${className}`}
    >
      {showImage ? (
        <div
          className="relative"
          style={{ width: size, height: size }}
        >
          <Image
            src={logoUrl as string}
            alt=""
            fill
            sizes={`${size}px`}
            className="object-contain"
            priority={false}
            unoptimized
            onError={() => setImageFailed(true)}
          />
        </div>
      ) : (
        <div style={{ width: "min(86vw, " + size + "px)" }}>{mark}</div>
      )}
    </div>
  );
}