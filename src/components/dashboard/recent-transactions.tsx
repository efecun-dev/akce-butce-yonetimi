import Link from "next/link";
import { TransactionList } from "@/components/transactions/transaction-list";
import { buttonClass, Card, CardHeader, CardTitle } from "@/components/ui";
import type { MonthKey } from "@/lib/month";
import { emptyFilters, filtersHref, monthFilter } from "@/lib/transaction-filters";
import type { FilterOptions, TransactionSummary } from "@/lib/transaction-list";

type RecentTransactionsProps = {
  transactions: TransactionSummary[];
  options: FilterOptions;
  month: MonthKey;
  canEdit: boolean;
};

/** Ayın en yeni işlemleri; tümü işlem listesinde */
export function RecentTransactions({ month, ...list }: RecentTransactionsProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Son işlemler</CardTitle>
        <Link
          href={filtersHref({ ...emptyFilters, ...monthFilter(month) })}
          className={buttonClass({ variant: "ghost", size: "sm" })}
        >
          Tümünü gör
        </Link>
      </CardHeader>
      <TransactionList {...list} />
    </Card>
  );
}
