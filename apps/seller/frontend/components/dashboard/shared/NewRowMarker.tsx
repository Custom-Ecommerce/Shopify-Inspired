"use client";

import { useEffect, useRef } from "react";
import { addedRows } from "@/lib/new-rows";

/** Phase 5: washes a row that has just been added to the table beside it, once (motion.css, .mz-new-row). Takes ids only, so a server-rendered table can use it. */
export function NewRowMarker({ ids }: { ids: readonly string[] }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const previous = useRef<readonly string[] | null>(null);
  useEffect(() => {
    const added = addedRows(previous.current, ids);
    previous.current = ids;
    for (const id of added) {
      anchor.current?.parentElement?.querySelector(`tr[data-row-id="${CSS.escape(id)}"]`)?.classList.add("mz-new-row");
    }
  }, [ids]);
  return <span ref={anchor} hidden />;
}
