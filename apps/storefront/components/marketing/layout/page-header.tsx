import * as React from "react";
import { Container } from "@/components/shared/container";

export interface PageHeaderProps {
  /** Id of the h1. Each page has exactly one h1. */
  id?: string;
  eyebrow?: string;
  title: string;
  lead?: string;
  /** Actions or details that belong to the heading. */
  children?: React.ReactNode;
}

/** Shared header for every inner marketing page: one h1 on the same left edge, the same rhythm above and below. */
export function PageHeader({ id = "page-title", eyebrow, title, lead, children }: PageHeaderProps) {
  return (
    <Container className="pb-10 pt-10 md:pb-14 md:pt-16">
      <div className="flex flex-col gap-4">
        {eyebrow && eyebrow !== title ? <p className="text-base font-medium text-muted-foreground">{eyebrow}</p> : null}
        <h1 id={id} className="mk-h1 max-w-3xl text-foreground">
          {title}
        </h1>
        {lead ? <p className="mk-lead text-muted-foreground">{lead}</p> : null}
        {children}
      </div>
    </Container>
  );
}
