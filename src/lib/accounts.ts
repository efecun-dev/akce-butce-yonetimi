import "server-only";
import type { AccountType } from "@/generated/prisma/client";
import { accountBalance, fromKurus, summarizeBalances } from "@/lib/account-balance";
import { getDb } from "@/lib/db";

export type AccountSummary = {
  id: string;
  name: string;
  type: AccountType;
  color: string | null;
  isArchived: boolean;
  /** "12450.75" biçiminde */
  openingBalance: string;
  balance: string;
  /** İşlemi ya da tekrarlayan işlemi olan hesap silinemez, yalnızca arşivlenir */
  hasTransactions: boolean;
};

/** Alanın hesapları, güncel bakiyeleri ve arşivlenmemişlerin toplamı */
export async function listAccounts(workspaceId: string) {
  const db = getDb();
  const [accounts, outgoing, incoming] = await Promise.all([
    db.financeAccount.findMany({
      where: { workspaceId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { _count: { select: { recurring: true, incomingRecurring: true } } },
    }),
    db.transaction.groupBy({
      by: ["accountId", "type"],
      where: { workspaceId },
      _sum: { amount: true },
    }),
    db.transaction.groupBy({
      by: ["toAccountId"],
      where: { workspaceId, type: "TRANSFER" },
      _sum: { amount: true },
    }),
  ]);

  const kurusById = new Map<string, number>();
  const rows: AccountSummary[] = accounts.map((account) => {
    const own = outgoing.filter((g) => g.accountId === account.id);
    const sum = (type: string) => own.find((g) => g.type === type)?._sum.amount;
    const received = incoming.find((g) => g.toAccountId === account.id);
    const kurus = accountBalance({
      opening: account.openingBalance,
      income: sum("INCOME"),
      expense: sum("EXPENSE"),
      transferOut: sum("TRANSFER"),
      transferIn: received?._sum.amount,
    });
    kurusById.set(account.id, kurus);
    return {
      id: account.id,
      name: account.name,
      type: account.type,
      color: account.color,
      isArchived: account.isArchived,
      openingBalance: account.openingBalance.toFixed(2),
      balance: fromKurus(kurus),
      hasTransactions:
        own.length > 0 ||
        received !== undefined ||
        account._count.recurring + account._count.incomingRecurring > 0,
    };
  });

  const { assets, debts, net } = summarizeBalances(
    rows.filter((a) => !a.isArchived).map((a) => kurusById.get(a.id) ?? 0),
  );
  return {
    accounts: rows,
    totals: { assets: fromKurus(assets), debts: fromKurus(debts), net: fromKurus(net) },
  };
}
