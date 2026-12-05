"use client";

import { useEffect, useMemo, useState } from "react";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { Textarea } from "@/components/ui/textarea";
import { useDashboard } from "@/lib/dashboard-context";
import {
  POS_FIELD_KEYS,
  POS_RECEIPT_STORE_NAME_MAX,
  POS_RECEIPT_TEXT_MAX,
  formFromPos,
  isPosDirty,
  posBody,
  posProblems,
  type PosSettingsForm,
} from "@/lib/pos-settings-view";
import { roleCan } from "@/lib/role-access";
import { ManagerPinCard } from "./ManagerPinCard";
import { Field, SaveBar, TextField, useTabSave, type TabProps } from "./shared";

/**
 * Sprint 10 (S10-B4, owner additions 3 and 4): the POS tab. The cashier discount limit and the receipt texts, saved through the grouped PATCH ({ pos: {...} },
 * settings.write: owner and manager). Under it, the signed-in owner's or manager's own manager PIN (pos.approve).
 */
export function PosTab({ settings, save, onDirty }: TabProps) {
  const { activeStore } = useDashboard();
  const saved = useMemo(() => formFromPos(settings.pos), [settings.pos]);
  const [form, setForm] = useState<PosSettingsForm>(saved);
  const run = useTabSave(save);

  useEffect(() => {
    setForm(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.updatedAt]);

  const dirty = isPosDirty(saved, form);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const problems = posProblems(form);
    if (Object.keys(problems).length > 0) {
      run.setFieldErrors(problems);
      return;
    }
    const body = posBody(saved, form);
    if (body === null) return;
    await run.run(body, "POS settings saved.");
  }

  const errorOf = (key: keyof PosSettingsForm): string | undefined => run.fieldErrors[POS_FIELD_KEYS[key]];

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
        <SectionCard title="Point of sale" description="How the counter works for your cashiers, and what the printed receipt says.">
          <div className="flex flex-col gap-5">
            <TextField
              id="posDiscountLimit"
              label="Cashier discount limit (%)"
              inputMode="numeric"
              value={form.discountLimit}
              onChange={(value) => setForm({ ...form, discountLimit: value })}
              error={errorOf("discountLimit")}
              hint="A cashier can give up to this percent off a sale. Above it, a manager enters their PIN. From 0 to 100."
            />
            <TextField
              id="posReceiptStoreName"
              label="Store name on the receipt"
              value={form.receiptStoreName}
              placeholder={activeStore.name}
              onChange={(value) => setForm({ ...form, receiptStoreName: value })}
              error={errorOf("receiptStoreName")}
              counter={{ used: form.receiptStoreName.trim().length, max: POS_RECEIPT_STORE_NAME_MAX }}
              hint="Leave empty to print your store's name."
            />
            <Field
              id="posReceiptHeader"
              label="Receipt header"
              error={errorOf("receiptHeader")}
              counter={{ used: form.receiptHeader.trim().length, max: POS_RECEIPT_TEXT_MAX }}
              hint="Printed under the name: an address, a phone number or opening hours."
            >
              <Textarea
                id="posReceiptHeader"
                rows={3}
                value={form.receiptHeader}
                aria-invalid={errorOf("receiptHeader") !== undefined}
                aria-describedby={errorOf("receiptHeader") ? "posReceiptHeader-error" : undefined}
                onChange={(event) => setForm({ ...form, receiptHeader: event.target.value })}
              />
            </Field>
            <Field
              id="posReceiptFooter"
              label="Receipt footer"
              error={errorOf("receiptFooter")}
              counter={{ used: form.receiptFooter.trim().length, max: POS_RECEIPT_TEXT_MAX }}
              hint="Printed at the bottom: a thank-you or your exchange policy."
            >
              <Textarea
                id="posReceiptFooter"
                rows={3}
                value={form.receiptFooter}
                aria-invalid={errorOf("receiptFooter") !== undefined}
                aria-describedby={errorOf("receiptFooter") ? "posReceiptFooter-error" : undefined}
                onChange={(event) => setForm({ ...form, receiptFooter: event.target.value })}
              />
            </Field>
            <p className="text-sm text-muted-foreground">Plain text only. A receipt already printed keeps the words it had.</p>
            <SaveBar dirty={dirty} busy={run.busy} feedback={run.feedback} />
          </div>
        </SectionCard>
      </form>
      {roleCan(activeStore.role, "pos.approve") ? <ManagerPinCard /> : null}
    </div>
  );
}
