"use client";

import { useActionState, useState, useTransition } from "react";
import { clearBudget, saveBudget, type BudgetFormState } from "@/app/actions/budgets";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, Input, Select, useToast } from "@/components/ui";
import type { BudgetRow } from "@/lib/budgets";
import { alertThresholds } from "@/lib/budget-status";
import { formatAmountText, formatMoney, formatMonth, parseMoney } from "@/lib/format";
import { firstDay, type MonthKey } from "@/lib/month";

/** Yüzde ekleri okunuşa göre: %50’si, %60’ı */
const suffixes = { 50: "’si", 60: "’ı", 70: "’i", 80: "’i", 90: "’ı" };
const thresholdOptions = alertThresholds.map((value) => ({
  value: String(value),
  label:
    value === 100 ? "Yalnızca limit aşılınca" : `Limitin %${value}${suffixes[value]} harcanınca`,
}));

type BudgetFormProps = { row: BudgetRow; month: MonthKey; onDone: () => void };

/** Bir kategorinin o aydaki limiti: koyma, değiştirme, kaldırma */
export function BudgetForm({ row, month, onDone }: BudgetFormProps) {
  const toast = useToast();
  const [amount, setAmount] = useState(() => formatAmountText(row.amount ?? ""));
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemove] = useTransition();
  const [state, formAction, saving] = useActionState<BudgetFormState, FormData>(
    async (prev, formData) => {
      const next = await saveBudget(prev, formData);
      if (next.ok) {
        toast(`${row.name} limiti: ${formatMoney(parseMoney(amount) ?? 0)}`);
        onDone();
      }
      return next;
    },
    {},
  );

  function remove() {
    setRemoveError(null);
    startRemove(async () => {
      const result = await clearBudget(row.categoryId, month);
      if (!result.ok) {
        setRemoveError(result.error);
        return;
      }
      toast(`${row.name} limiti kaldırıldı`);
      onDone();
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-3.5">
      <FormAlert message={state.errors?.form ?? removeError} />
      <input type="hidden" name="categoryId" value={row.categoryId} />
      <input type="hidden" name="month" value={month} />
      <Input
        id="budget-amount"
        name="amount"
        label="Aylık limit (₺)"
        hint={`${formatMonth(firstDay(month))} için geçerli${row.parentName ? "" : "; alt kategorilerin harcamaları da sayılır"}. O ay ${formatMoney(row.spent)} harcandı.`}
        data-autofocus
        placeholder="0,00"
        inputMode="decimal"
        autoComplete="off"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        onBlur={() => setAmount((text) => formatAmountText(text))}
        error={state.errors?.amount}
        inputClassName="h-control-lg text-base font-semibold tabular-nums"
      />
      <Select
        id="budget-threshold"
        name="alertThreshold"
        label="Uyarı"
        defaultValue={String(row.alertThreshold)}
        options={thresholdOptions}
        error={state.errors?.alertThreshold}
      />
      <div className="mt-1 flex justify-end gap-2">
        {row.amount !== null && (
          <Button
            variant="ghost"
            disabled={removing || saving}
            onClick={remove}
            className="text-error mr-auto"
          >
            {removing ? "Kaldırılıyor…" : "Limiti kaldır"}
          </Button>
        )}
        <Button variant="ghost" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={saving || removing}>
          {saving ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}
