import type { FilterOptions, TransactionSummary } from "@/lib/transaction-list";
import type { EntryFormData } from "@/lib/transactions";
import { withArchiveLabel } from "./archive-label";

/** Açık hesap ve kategoriler; işlemin kendi hesapları ya da kategorisi arşivdeyse onlar da kalır */
export function editFormData(
  { accounts, categories }: FilterOptions,
  {
    accountId,
    toAccountId,
    category,
  }: Pick<TransactionSummary, "accountId" | "toAccountId" | "category">,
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
