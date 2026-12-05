import { whatsappHref } from "@markaz/storefront-data";
import { Facebook, Instagram, MessageCircle, Music2 } from "lucide-react";
import type { StoreVM } from "@markaz/storefront-data";
import { cn } from "../lib/cn";

/** The store's social links, only the ones it set. Null when there are none. */
export function SocialLinks({ social, compact = false, className }: { social: StoreVM["social"]; compact?: boolean; className?: string }) {
  const icons = [
    social?.facebook ? { href: social.facebook, label: "Facebook", Icon: Facebook } : null,
    social?.instagram ? { href: social.instagram, label: "Instagram", Icon: Instagram } : null,
    social?.tiktok ? { href: social.tiktok, label: "TikTok", Icon: Music2 } : null,
    social?.whatsapp ? { href: whatsappHref(social.whatsapp), label: "WhatsApp", Icon: MessageCircle } : null,
  ].filter((item) => item !== null);
  if (icons.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap", compact ? "gap-0" : "gap-2", className)}>
      {icons.map(({ href, label, Icon }) => (
        <li key={label}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cn("inline-flex size-11 items-center justify-center rounded-full transition-colors duration-(--duration-fast)", compact ? "hover:bg-accent" : "border border-current/30 hover:border-current")}>
            <Icon aria-hidden className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
