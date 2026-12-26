"use client";

import { useState, useTransition } from "react";
import { copyBudgets } from "@/app/actions/budgets";
import { Button, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatMonth } from "@/lib/format";
import { firstDay, shiftMonth, type MonthKey } from "@/lib/month";

type CopyBudgetsProps = {
  month: MonthKey;
  /** Kopyalanabilecek limit sayısı */
  count: number;
  /** Bu ay hiç limit yok: düğme öne çıkar */
  isEmpty: boolean;
};

/** Önceki ayın limitlerini bu aya kopyalar; bu ay konmuş limitler değişmez */
export function CopyBudgets({ month, count, isEmpty }: CopyBudgetsProps) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const previous = formatMonth(firstDay(shiftMonth(month, -1)));

  const copy = () =>
    startTransition(async () => {
      const result = await copyBudgets(month);
      setError(result.ok ? "" : result.error);
      if (!result.ok) return;
      toast(
        result.count > 0
          ? `${result.count} limit kopyalandı: ${previous}`
          : "Kopyalanacak limit kalmamış",
      );
    });

  return (
    <div
      className={cn(
        "flex gap-x-3 gap-y-2",
        isEmpty
          ? "flex-col items-center pb-6"
          : "border-line mt-2 flex-wrap items-center justify-between border-t pt-3",
      )}
    >
      {!isEmpty && (
        <p className="text-muted text-sm">
          {previous} bütçesinden {count} limit bu ay yok
        </p>
      )}
      <Button
        variant={isEmpty ? "primary" : "secondary"}
        size={isEmpty ? "md" : "sm"}
        onClick={copy}
        disabled={pending}
      >
        {pending
          ? "Kopyalanıyor…"
          : isEmpty
            ? `${previous} bütçesini kopyala (${count} limit)`
            : "Kopyala"}
      </Button>
      {error && (
        <p role="alert" className="text-error w-full text-center text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
