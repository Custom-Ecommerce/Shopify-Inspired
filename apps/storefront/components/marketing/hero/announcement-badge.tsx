import { Badge } from "@/components/ui/badge";

export function AnnouncementBadge({ strong, detail }: { strong: string; detail: string }) {
  return (
    <Badge variant="outline" className="h-8 gap-3 rounded-full border-border bg-surface-1 px-3.5 text-sm font-normal text-muted-foreground">
      {strong ? <span className="font-medium text-foreground">{strong}</span> : null}
      {strong && detail ? <span aria-hidden="true" className="hidden h-3.5 w-px bg-border sm:block" /> : null}
      {detail ? <span className={strong ? "hidden sm:inline" : undefined}>{detail}</span> : null}
    </Badge>
  );
}
