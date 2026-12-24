"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui";
import { formatDayLabel } from "@/lib/format";
import type { FilterOptions, TransactionSummary } from "@/lib/transaction-list";
import { editFormData } from "./edit-form-data";
import { EntryForm } from "./entry-form";
import { TransactionRow } from "./transaction-row";

type TransactionListProps = {
  transactions: TransactionSummary[];
  options: FilterOptions;
  /** Satırlar düzenleme penceresini açar */
  canEdit: boolean;
};

/** İşlemler güne göre gruplu; en yeni gün üstte */
export function TransactionList({ transactions, options, canEdit }: TransactionListProps) {
  const [editing, setEditing] = useState<TransactionSummary | null>(null);
  const close = () => setEditing(null);
  const days = Map.groupBy(transactions, (t) => t.date);

  return (
    <div className="flex flex-col gap-4">
      {[...days].map(([date, items]) => (
        <section key={date} aria-labelledby={`gun-${date}`}>
          <h3 id={`gun-${date}`} className="text-muted mb-0.5 text-xs font-medium">
            {formatDayLabel(date)}
          </h3>
          <ul className="divide-line flex flex-col divide-y">
            {items.map((transaction) => (
              <li key={transaction.id}>
                {canEdit ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setEditing(transaction)}
                    className="hover:bg-surface-2 focus-visible:outline-primary -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-2 text-left transition-colors focus-visible:outline-2"
                  >
                    <TransactionRow transaction={transaction} />
                  </button>
                ) : (
                  <div className="flex items-center gap-3 py-2">
                    <TransactionRow transaction={transaction} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Dialog open={editing !== null} onClose={close} title="İşlemi düzenle">
        {editing && (
          <EntryForm data={editFormData(options, editing)} entry={editing} onDone={close} />
        )}
      </Dialog>
    </div>
  );
}
