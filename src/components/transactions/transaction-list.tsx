"use client";

import { useState } from "react";
import { CategoryBadge } from "@/components/categories/category-icon";
import { TransferIcon } from "@/components/icons";
import { Amount, Dialog, IconBadge } from "@/components/ui";
import { formatDayLabel } from "@/lib/format";
import type { FilterOptions, TransactionSummary } from "@/lib/transaction-list";
import type { EntryType } from "@/lib/transaction-schema";
import type { EntryFormData } from "@/lib/transactions";
import { withArchiveLabel } from "./archive-label";
import { EntryForm, type EditedEntry } from "./entry-form";

type TransactionListProps = {
  transactions: TransactionSummary[];
  options: FilterOptions;
  /** Satırlar düzenleme penceresini açar */
  canEdit: boolean;
};

/** İşlemler güne göre gruplu; en yeni gün üstte */
export function TransactionList({ transactions, options, canEdit }: TransactionListProps) {
  const [editing, setEditing] = useState<EditedEntry | null>(null);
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
            {items.map((transaction) => {
              const entry = canEdit ? toEditedEntry(transaction) : null;
              return (
                <li key={transaction.id}>
                  {entry ? (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setEditing(entry)}
                      className="hover:bg-surface-2 focus-visible:outline-primary -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-2 text-left transition-colors focus-visible:outline-2"
                    >
                      <RowContent transaction={transaction} />
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 py-2">
                      <RowContent transaction={transaction} />
                    </div>
                  )}
                </li>
              );
            })}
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

function RowContent({ transaction }: { transaction: TransactionSummary }) {
  const { type, amount, note, category, accountName, toAccountName } = transaction;
  const isTransfer = type === "TRANSFER";
  const name = category?.name ?? "Transfer";
  const account = isTransfer ? `${accountName} → ${toAccountName}` : accountName;

  return (
    <>
      {category ? (
        <CategoryBadge icon={category.icon} color={category.color} />
      ) : (
        <IconBadge icon={TransferIcon} color={null} />
      )}
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-sm font-medium">{note ?? name}</span>
        <span className="text-muted truncate text-xs">
          {note ? `${name} · ${account}` : account}
        </span>
      </span>
      <Amount
        value={type === "EXPENSE" ? `-${amount}` : amount}
        showSign={type === "INCOME"}
        tone={type === "INCOME" ? "income" : "neutral"}
        className="text-sm font-semibold"
      />
    </>
  );
}

/** Transferin formu ayrı olduğu için null döner */
function toEditedEntry(transaction: TransactionSummary): EditedEntry | null {
  const { id, type, amount, date, accountId, category, note } = transaction;
  if (type === "TRANSFER" || !category) return null;
  return { id, type, amount, date, accountId, categoryId: category.id, note };
}

/** Açık hesap ve kategoriler; işlemin kendi hesabı ya da kategorisi arşivdeyse o da seçili kalabilsin */
function editFormData({ accounts, categories }: FilterOptions, entry: EditedEntry): EntryFormData {
  const usable = (ownId: string) => (option: { id: string; isArchived: boolean }) =>
    !option.isArchived || option.id === ownId;
  const labelled = <T extends { name: string; isArchived: boolean }>(option: T) => ({
    ...option,
    name: withArchiveLabel(option),
  });
  const ofKind = (kind: EntryType) =>
    categories
      .filter((c) => c.kind === kind)
      .filter(usable(entry.categoryId))
      .map(labelled);
  return {
    accounts: accounts.filter(usable(entry.accountId)).map(labelled),
    categories: { EXPENSE: ofKind("EXPENSE"), INCOME: ofKind("INCOME") },
    defaultAccountId: entry.accountId,
  };
}
