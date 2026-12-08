"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface ActiveLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/** A navigation link that says which page you are on (aria-current, which the styles read). A link to a block of the home page is never "the current page". */
export function ActiveLink({ href, children, className, onClick }: ActiveLinkProps) {
  const pathname = usePathname();
  const current = !href.includes("#") && (pathname === href || (href !== "/" && pathname.startsWith(href + "/")));
  return (
    <Link href={href} onClick={onClick} aria-current={current ? "page" : undefined} className={className}>
      {children}
    </Link>
  );
}
