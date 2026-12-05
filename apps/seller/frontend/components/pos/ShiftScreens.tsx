"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { PosShift } from "@markaz/contracts/pos";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { jsonInit, posPath, readAnswer } from "@/lib/pos-api";
import { parseRupees } from "@/lib/pos-cart";
import {
  DEFAULT_REGISTER,
  closedShiftRows,
  countedCashProblem,
  differenceText,
  openShiftBody,
  openShiftProblems,
  registerStorageKey,
  shiftErrorText,
  type OpenShiftForm,
} from "@/lib/pos-shift-view";

/** Sprint 10 (S10-B4, EP-34.US04.T02): open a shift (register and starting cash). The register name is remembered on this device. */
export function OpenShiftScreen({ storeId, onOpened }: { storeId: string; onOpened: (shift: PosShift) => void }) {
  const storeFetch = useStoreFetch();
  const [form, setForm] = useState<OpenShiftForm>({ register: DEFAULT_REGISTER, startingCash: "" });
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const kept = window.localStorage.getItem(registerStorageKey(storeId));
      if (kept) setForm((current) => ({ ...current, register: kept }));
    } catch {
      // No storage: the default register name.
    }
  }, [storeId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = openShiftProblems(form);
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setError(null);
    const answer = await readAnswer<{ shift: PosShift }>(storeFetch(posPath(storeId, "shifts"), jsonInit("POST", openShiftBody(form))));
    setBusy(false);
    if (answer.ok && answer.data?.shift) {
      try {
        window.localStorage.setItem(registerStorageKey(storeId), form.register.trim());
      } catch {
        // Not remembered; nothing else depends on it.
      }
      onOpened(answer.data.shift);
      return;
    }
    if (answer.field === "register" || answer.field === "startingCash") setProblems({ [answer.field]: answer.message ?? "Check this field." });
    setError(shiftErrorText(answer.status, answer.code, answer.message));
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 flex w-full max-w-md flex-col gap-5 p-4" noValidate>
      <div>
        <h2 className="text-2xl font-semibold">Open a shift</h2>
        <p className="text-muted-foreground">Count the cash in the drawer before the first sale.</p>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="shift-register">Register</Label>
        <Input
          id="shift-register"
          className="h-12 text-base"
          value={form.register}
          maxLength={40}
          aria-invalid={problems.register ? true : undefined}
          aria-describedby={problems.register ? "shift-register-error" : undefined}
          onChange={(event) => setForm({ ...form, register: event.target.value })}
        />
        {problems.register ? (
          <p id="shift-register-error" className="text-sm text-destructive">
            {problems.register}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="shift-cash">Starting cash (Rs.)</Label>
        <Input
          id="shift-cash"
          className="h-14 text-2xl tabular-nums"
          inputMode="numeric"
          placeholder="0"
          autoFocus
          value={form.startingCash}
          aria-invalid={problems.startingCash ? true : undefined}
          aria-describedby={problems.startingCash ? "shift-cash-error" : undefined}
          onChange={(event) => setForm({ ...form, startingCash: event.target.value })}
        />
        {problems.startingCash ? (
          <p id="shift-cash-error" className="text-sm text-destructive">
            {problems.startingCash}
          </p>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-14 text-lg" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Open shift
      </Button>
    </form>
  );
}

/** Close the shift: the counted cash, then the summary with the difference (short or over), as the server worked it out. */
export function CloseShiftDialog({
  storeId,
  shift,
  open,
  onOpenChange,
  cartHasItems,
  onClosed,
}: {
  storeId: string;
  shift: PosShift;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cartHasItems: boolean;
  onClosed: () => void;
}) {
  const storeFetch = useStoreFetch();
  const [counted, setCounted] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState<PosShift | null>(null);

  useEffect(() => {
    if (open) {
      setCounted("");
      setProblem(null);
      setError(null);
      setClosed(null);
    }
  }, [open]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = countedCashProblem(counted);
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    const answer = await readAnswer<{ shift: PosShift }>(
      storeFetch(posPath(storeId, `shifts/${encodeURIComponent(shift.id)}/close`), jsonInit("POST", { countedCash: parseRupees(counted) ?? 0, revision: shift.revision })),
    );
    setBusy(false);
    if (answer.ok && answer.data?.shift) {
      setClosed(answer.data.shift);
      return;
    }
    setError(shiftErrorText(answer.status, answer.code, answer.message));
  }

  function finishClose() {
    onOpenChange(false);
    onClosed();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (closed ? finishClose() : onOpenChange(next))}>
      <DialogContent className="sm:max-w-md">
        {closed ? (
          <div className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Shift closed</DialogTitle>
              <DialogDescription>{closed.register}</DialogDescription>
            </DialogHeader>
            <dl className="flex flex-col gap-1 text-sm">
              {closedShiftRows(closed).map((row) => (
                <div key={row.label} className="flex justify-between">
                  <dt>{row.label}</dt>
                  <dd className="tabular-nums">{row.amount}</dd>
                </div>
              ))}
            </dl>
            <p className={closed.difference === 0 ? "rounded-lg bg-muted/60 p-3 text-xl font-semibold" : "rounded-lg bg-destructive/10 p-3 text-xl font-semibold text-destructive"} role="status">
              {differenceText(closed.difference)}
            </p>
            <DialogFooter>
              <Button className="h-12 px-5" onClick={finishClose}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <DialogHeader>
              <DialogTitle>Close shift</DialogTitle>
              <DialogDescription>Count the cash in the drawer. The expected cash and the difference are worked out when you close.</DialogDescription>
            </DialogHeader>
            {cartHasItems ? <p className="rounded-lg bg-muted/60 p-3 text-sm">The cart still has items. They stay on this device for the next shift.</p> : null}
            <div className="flex flex-col gap-1">
              <Label htmlFor="close-counted">Counted cash (Rs.)</Label>
              <Input
                id="close-counted"
                className="h-14 text-2xl tabular-nums"
                inputMode="numeric"
                autoFocus
                value={counted}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? "close-counted-error" : undefined}
                onChange={(event) => setCounted(event.target.value)}
              />
              {problem ? (
                <p id="close-counted-error" className="text-sm text-destructive">
                  {problem}
                </p>
              ) : null}
            </div>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" className="h-12 px-5" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" className="h-12 px-5" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                Close shift
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
