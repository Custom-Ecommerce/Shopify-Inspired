"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { FormAlert } from "@/components/auth/AccountCard";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActiveStoreId } from "@/lib/dashboard-context";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { jsonInit, posPath, readAnswer } from "@/lib/pos-api";
import { pinErrorText, pinInput, pinProblems } from "@/lib/pos-settings-view";

/**
 * Sprint 10 (S10-B4, owner addition 4): the signed-in owner or manager sets or changes their own manager PIN (PUT /api/stores/:id/pos/pin). The PIN is typed
 * twice, sent once, and cleared from the form whatever the answer: it is never shown back, kept in the browser or saved anywhere but as the server's hash.
 */
export function ManagerPinCard() {
  const storeId = useActiveStoreId();
  const storeFetch = useStoreFetch();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = pinProblems(pin, confirm);
    setProblems(found);
    setFeedback(null);
    if (Object.keys(found).length > 0) return;
    const body = { pin };
    setPin("");
    setConfirm("");
    setBusy(true);
    const answer = await readAnswer<{ set: boolean }>(storeFetch(posPath(storeId, "pin"), jsonInit("PUT", body)));
    setBusy(false);
    setFeedback(answer.ok ? { tone: "success", text: "Your manager PIN is saved. Use it to approve discounts and voids at the counter." } : { tone: "error", text: pinErrorText(answer.status, answer.message) });
  }

  return (
    <form onSubmit={submit} noValidate autoComplete="off">
      <SectionCard title="Your manager PIN" description="4 to 6 digits. You type it at the counter to approve a discount above the cashier limit, a void or a refund. Setting a new PIN replaces the old one.">
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="managerPin">New PIN</Label>
              <Input
                id="managerPin"
                className="h-12 text-center text-xl tracking-[0.4em]"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={pin}
                aria-invalid={problems.pin ? true : undefined}
                aria-describedby={problems.pin ? "managerPin-error" : undefined}
                onChange={(event) => setPin(pinInput(event.target.value))}
              />
              {problems.pin ? (
                <p id="managerPin-error" className="text-sm text-destructive">
                  {problems.pin}
                </p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="managerPinConfirm">Type it again</Label>
              <Input
                id="managerPinConfirm"
                className="h-12 text-center text-xl tracking-[0.4em]"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={confirm}
                aria-invalid={problems.confirm ? true : undefined}
                aria-describedby={problems.confirm ? "managerPinConfirm-error" : undefined}
                onChange={(event) => setConfirm(pinInput(event.target.value))}
              />
              {problems.confirm ? (
                <p id="managerPinConfirm-error" className="text-sm text-destructive">
                  {problems.confirm}
                </p>
              ) : null}
            </div>
          </div>
          {feedback ? <FormAlert tone={feedback.tone}>{feedback.text}</FormAlert> : null}
          <Button type="submit" className="min-h-12 w-full sm:w-auto" disabled={busy || pin === ""}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Save PIN
          </Button>
        </div>
      </SectionCard>
    </form>
  );
}
