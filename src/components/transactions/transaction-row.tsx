import { CategoryBadge } from "@/components/categories/category-icon";
import { RepeatIcon, TransferIcon } from "@/components/icons";
import { Amount, IconBadge } from "@/components/ui";
import type { TransactionSummary } from "@/lib/transaction-list";

type RowTransaction = Omit<TransactionSummary, "isRecurring"> & { isRecurring?: boolean };

/** İşlem satırının içi: ikon, ad, kategori ve hesap, tutar */
export function TransactionRow({ transaction }: { transaction: RowTransaction }) {
  const { type, amount, note, category, accountName, toAccountName, isRecurring } = transaction;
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
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium">{note ?? name}</span>
          {isRecurring && (
            <span title="Tekrarlayan işlem" className="text-muted shrink-0">
              <RepeatIcon width={13} height={13} />
              <span className="sr-only">Tekrarlayan işlem</span>
            </span>
          )}
        </span>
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
