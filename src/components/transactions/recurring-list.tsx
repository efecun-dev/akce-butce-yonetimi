"use client";

import { useState, useTransition } from "react";
import { pauseRecurring } from "@/app/actions/transactions";
import { Badge, Button, Dialog } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { frequencyInfo } from "@/lib/recurrence";
import type { RecurringSummary } from "@/lib/recurring";
import type { FilterOptions } from "@/lib/transaction-list";
import { editFormData } from "./edit-form-data";
import { EntryForm } from "./entry-form";
import { TransactionRow } from "./transaction-row";

type RecurringListProps = { rules: RecurringSummary[]; options: FilterOptions; canEdit: boolean };

const statusLabels = { paused: "Duraklatıldı", blocked: "Arşivde", ended: "Bitti" };

/** Tekrarlayan işlemler; satır düzenleme penceresini açar */
export function RecurringList({ rules, options, canEdit }: RecurringListProps) {
  const [editing, setEditing] = useState<RecurringSummary | null>(null);
  const close = () => setEditing(null);
  return (
    <>
      <ul className="divide-line flex flex-col divide-y">
        {rules.map((rule) => (
          <RecurringItem
            key={rule.id}
            rule={rule}
            canEdit={canEdit}
            onEdit={() => setEditing(rule)}
          />
        ))}
      </ul>
      <Dialog open={editing !== null} onClose={close} title="Tekrarı düzenle">
        {editing && (
          <EntryForm data={editFormData(options, editing)} rule={editing} onDone={close} />
        )}
      </Dialog>
    </>
  );
}

function RecurringItem({
  rule,
  canEdit,
  onEdit,
}: {
  rule: RecurringSummary;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { status, note, category } = rule;
  const isPaused = status === "paused";
  const name = note ?? category?.name ?? "Transfer";

  function togglePause() {
    setError(null);
    startTransition(async () => {
      const result = await pauseRecurring(rule.id, !isPaused);
      if (!result.ok) setError(result.error);
    });
  }

  const row = <TransactionRow transaction={rule} />;
  return (
    <li className={cn("flex flex-col gap-1 py-1", pending && "opacity-60")}>
      {canEdit ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onEdit}
          className="hover:bg-surface-2 focus-visible:outline-primary -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2"
        >
          {row}
        </button>
      ) : (
        <div className="flex items-center gap-3 py-1.5">{row}</div>
      )}
      <div className="min-h-control-sm flex items-center gap-2 pl-11 text-xs">
        <span className="text-muted min-w-0 flex-1">
          {frequencyInfo[rule.frequency].label}
          {status === "active" && ` · Sıradaki: ${formatDate(rule.date)}`}
          {rule.endDate && ` · Son: ${formatDate(rule.endDate)}`}
        </span>
        {status !== "active" && (
          <Badge tone={status === "blocked" ? "warn" : "neutral"}>{statusLabels[status]}</Badge>
        )}
        {canEdit && (status === "active" || isPaused) && (
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={togglePause}
            aria-label={`${isPaused ? "Sürdür" : "Duraklat"}: ${name}`}
          >
            {isPaused ? "Sürdür" : "Duraklat"}
          </Button>
        )}
      </div>
      {status === "blocked" && (
        <p className="text-muted pl-11 text-xs">
          Hesabı ya da kategorisi arşivde olduğu için işlem eklenmiyor.
        </p>
      )}
      {error && (
        <p role="alert" className="text-error pl-11 text-xs">
          {error}
        </p>
      )}
    </li>
  );
}
