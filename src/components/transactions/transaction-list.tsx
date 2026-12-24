"use client";

import { useState } from "react";
import { CategoryBadge } from "@/components/categories/category-icon";
import { TransferIcon } from "@/components/icons";
import { Amount, Dialog, IconBadge } from "@/components/ui";
import { formatDayLabel } from "@/lib/format";
import type { FilterOptions, TransactionSummary } from "@/lib/transaction-list";
import type { EntryFormData } from "@/lib/transactions";
import { withArchiveLabel } from "./archive-label";
import { EntryForm } from "./entry-form";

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
                    <RowContent transaction={transaction} />
                  </button>
                ) : (
                  <div className="flex items-center gap-3 py-2">
                    <RowContent transaction={transaction} />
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

/** Açık hesap ve kategoriler; işlemin kendi hesapları ya da kategorisi arşivdeyse onlar da kalır */
function editFormData(
  { accounts, categories }: FilterOptions,
  { accountId, toAccountId, category }: TransactionSummary,
): EntryFormData {
  const own = [accountId, toAccountId, category?.id];
  const usable = <T extends { id: string; name: string; isArchived: boolean }>(options: T[]) =>
    options
      .filter((option) => !option.isArchived || own.includes(option.id))
      .map((option) => ({ ...option, name: withArchiveLabel(option) }));
  const usableCategories = usable(categories);
  return {
    accounts: usable(accounts),
    categories: {
      EXPENSE: usableCategories.filter((c) => c.kind === "EXPENSE"),
      INCOME: usableCategories.filter((c) => c.kind === "INCOME"),
    },
    defaultAccountId: accountId,
  };
}
