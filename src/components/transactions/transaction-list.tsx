import { CategoryBadge } from "@/components/categories/category-icon";
import { TransferIcon } from "@/components/icons";
import { Amount, IconBadge } from "@/components/ui";
import { formatDayLabel } from "@/lib/format";
import type { TransactionSummary } from "@/lib/transaction-list";

/** İşlemler güne göre gruplu; en yeni gün üstte */
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
  const days = Map.groupBy(transactions, (t) => t.date);
  return (
    <div className="flex flex-col gap-4">
      {[...days].map(([date, items]) => (
        <section key={date} aria-labelledby={`gun-${date}`}>
          <h3 id={`gun-${date}`} className="text-muted mb-1.5 text-xs font-medium">
            {formatDayLabel(date)}
          </h3>
          <ul className="divide-line flex flex-col divide-y">
            {items.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function TransactionRow({ transaction }: { transaction: TransactionSummary }) {
  const { type, amount, note, category, accountName, toAccountName } = transaction;
  const isTransfer = type === "TRANSFER";
  const name = category?.name ?? "Transfer";
  const account = isTransfer ? `${accountName} → ${toAccountName}` : accountName;

  return (
    <li className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
      {category ? (
        <CategoryBadge icon={category.icon} color={category.color} />
      ) : (
        <IconBadge icon={TransferIcon} color={null} />
      )}
      <div className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-sm font-medium">{note ?? name}</span>
        <span className="text-muted truncate text-xs">
          {note ? `${name} · ${account}` : account}
        </span>
      </div>
      <Amount
        value={type === "EXPENSE" ? `-${amount}` : amount}
        showSign={type === "INCOME"}
        tone={type === "INCOME" ? "income" : "neutral"}
        className="text-sm font-semibold"
      />
    </li>
  );
}
