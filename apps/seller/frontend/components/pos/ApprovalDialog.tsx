"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { ManagerApproval, PosCounterApprover } from "@markaz/contracts/pos";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pinInput } from "@/lib/pos-settings-view";

/**
 * Sprint 10 (S10-B4): a manager approves at the counter (a discount above the cashier limit, a void). They pick themselves and type their PIN. The PIN lives
 * only in this dialog's state and is cleared when the dialog closes or sends; it is never kept or shown.
 */
export function ApprovalDialog({
  open,
  approvers,
  title,
  description,
  error,
  busy,
  onCancel,
  onApprove,
  children,
}: {
  open: boolean;
  approvers: PosCounterApprover[];
  title: string;
  description: string;
  error: string | null;
  busy: boolean;
  onCancel: () => void;
  onApprove: (approval: ManagerApproval) => void;
  children?: React.ReactNode;
}) {
  const ready = approvers.filter((person) => person.pinSet);
  const [approverId, setApproverId] = useState("");
  const [pin, setPin] = useState("");

  useEffect(() => {
    setPin("");
    if (open) setApproverId((current) => (ready.some((person) => person.id === current) ? current : (ready[0]?.id ?? "")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, error]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (approverId === "" || !/^\d{4,6}$/.test(pin)) return;
    const approval = { approverId, pin };
    setPin("");
    onApprove(approval);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onCancel())}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4" autoComplete="off">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          {ready.length === 0 ? (
            <p className="text-sm">No owner or manager has set a manager PIN yet. Set one under Store Settings, POS.</p>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <Label htmlFor="approval-person">Manager</Label>
                <select
                  id="approval-person"
                  className="h-12 rounded-lg border bg-background px-3 text-base"
                  value={approverId}
                  onChange={(event) => setApproverId(event.target.value)}
                >
                  {ready.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} ({person.role === "owner" ? "Owner" : "Manager"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="approval-pin">PIN</Label>
                <Input
                  id="approval-pin"
                  className="h-12 text-center text-2xl tracking-[0.5em]"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pin}
                  autoFocus
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "approval-error" : undefined}
                  onChange={(event) => setPin(pinInput(event.target.value))}
                />
              </div>
            </>
          )}
          {error ? (
            <p id="approval-error" className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" className="h-12 px-5" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" className="h-12 px-5" disabled={busy || ready.length === 0 || !/^\d{4,6}$/.test(pin)}>
              {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Approve
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
