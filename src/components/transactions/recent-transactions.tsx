import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { can } from "@/lib/roles";
import { listRecentTransactions } from "@/lib/transactions";
import { getWorkspaceContext } from "@/lib/workspaces";
import { TransactionList } from "./transaction-list";

const LIMIT = 30;

/** Etkin alanın son işlemleri */
export async function RecentTransactions() {
  const { active } = await getWorkspaceContext();
  const transactions = await listRecentTransactions(active.id, LIMIT);

  if (transactions.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">Henüz işlem yok</p>
        <p className="text-muted max-w-sm text-sm">
          {can(active.role, "transactions:write")
            ? "İlk gelirini ya da giderini “İşlem ekle” düğmesiyle gir; burada gün gün listelenecek."
            : "Alanın üyeleri işlem girdikçe burada görünecek."}
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Son işlemler</CardTitle>
          <CardDescription>
            {transactions.length === LIMIT
              ? `En yeni ${LIMIT} işlem`
              : `${transactions.length} işlem`}
          </CardDescription>
        </div>
      </CardHeader>
      <TransactionList transactions={transactions} />
    </Card>
  );
}

export function RecentTransactionsSkeleton() {
  return (
    <div
      className="border-line bg-surface h-96 animate-pulse rounded-lg border"
      aria-hidden="true"
    />
  );
}
