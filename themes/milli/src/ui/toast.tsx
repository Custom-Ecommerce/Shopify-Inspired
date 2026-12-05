"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/*
 * One toast at a time, at the bottom, read out by screen readers (a polite live region that is always in the page). It offers at most one action (Undo,
 * View) and leaves after a few seconds, but not while the pointer or the keyboard is on it.
 */
export interface ToastMessage {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const SHOW_MS = 4500;

export function useToastState() {
  const [toast, setToast] = useState<(ToastMessage & { key: number }) | null>(null);
  const count = useRef(0);
  const show = useCallback((next: ToastMessage) => {
    count.current += 1;
    setToast({ ...next, key: count.current });
  }, []);
  const hide = useCallback(() => setToast(null), []);
  return { toast, show, hide };
}

export function Toaster({ toast, onDone }: { toast: (ToastMessage & { key: number }) | null; onDone: () => void }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!toast || held) return;
    const timer = window.setTimeout(onDone, SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [toast, held, onDone]);
  useEffect(() => setHeld(false), [toast?.key]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-(--z-toast) flex justify-center lg:bottom-6">
      {toast ? (
        <div
          key={toast.key}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          className="pointer-events-auto flex min-h-13 w-full max-w-sm items-center gap-3 rounded-soft bg-primary ps-4 pe-2 text-small text-primary-foreground shadow-lg animate-rise"
        >
          <Check aria-hidden className="size-4 shrink-0" />
          <span dir="auto" className="min-w-0 flex-1 py-2">
            {toast.message}
          </span>
          {toast.actionLabel ? (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                onDone();
              }}
              className="min-h-11 shrink-0 rounded-field px-3 font-bold underline underline-offset-4"
            >
              {toast.actionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
