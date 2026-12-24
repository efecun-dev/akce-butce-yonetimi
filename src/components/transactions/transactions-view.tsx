import Link from "next/link";
import { Amount, buttonClass, Card, Pagination } from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { can } from "@/lib/roles";
import {
  countFilters,
  filtersHref,
  parseFilters,
  type TransactionFilters,
} from "@/lib/transaction-filters";
import {
  dropUnknown,
  getFilterOptions,
  listTransactions,
  type TransactionPage,
} from "@/lib/transaction-list";
import { getWorkspaceContext } from "@/lib/workspaces";
import { TransactionFilterBar } from "./transaction-filter-bar";
import { TransactionList } from "./transaction-list";

type TransactionsViewProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Etkin alanın işlemleri: arama, filtreler ve sayfalı liste */
export async function TransactionsView({ searchParams }: TransactionsViewProps) {
  const { active } = await getWorkspaceContext();
  const optionsPromise = getFilterOptions(active.id);
  const parsed = parseFilters(await searchParams);
  // Hesap ya da kategori yoksa seçenekler beklenmeden sorgu başlar
  const filters =
    parsed.accountId || parsed.categoryId ? dropUnknown(parsed, await optionsPromise) : parsed;
  const [options, result] = await Promise.all([
    optionsPromise,
    listTransactions(active.id, filters),
  ]);

  const canWrite = can(active.role, "transactions:write");
  const isFiltered = countFilters(filters) > 0 || filters.search !== "";
  if (result.count === 0 && !isFiltered) {
    return <NoTransactions canAdd={canWrite} />;
  }

  return (
    <TransactionFilterBar key={active.id} filters={filters} options={options}>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-h-control-sm flex items-center gap-1">
            <h2 aria-live="polite" className="font-display text-base font-semibold">
              {result.count.toLocaleString("tr-TR")} işlem
            </h2>
            {isFiltered && (
              <Link
                href="/islemler"
                scroll={false}
                className={buttonClass({ variant: "ghost", size: "sm" })}
              >
                Filtreleri temizle
              </Link>
            )}
          </div>
          <Totals result={result} type={filters.type} />
        </div>
        {result.count > 0 ? (
          <TransactionList transactions={result.items} options={options} canEdit={canWrite} />
        ) : (
          <p className="text-muted py-8 text-center text-sm">
            Aramana ve filtrelere uyan işlem yok.
          </p>
        )}
        {result.pageCount > 1 && (
          <div className="border-line mt-4 border-t pt-3">
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => filtersHref({ ...filters, page })}
            />
          </div>
        )}
      </Card>
    </TransactionFilterBar>
  );
}

/** Listelenen işlemlerin toplamı. Transfer gelir ya da gider sayılmaz, yalnızca süzülünce görünür. */
function Totals({
  result: { count, totals },
  type,
}: {
  result: TransactionPage;
  type: TransactionFilters["type"];
}) {
  if (count === 0) return null;
  const { income, expense, transfer } = totals;
  const onlyTransfers = income === 0 && expense === 0;
  const items = [
    { label: "Gelir", value: income, tone: "income", show: income > 0 },
    { label: "Gider", value: -expense, tone: "neutral", show: expense > 0 },
    { label: "Fark", value: income - expense, tone: "neutral", show: income > 0 && expense > 0 },
    {
      label: "Transfer",
      value: transfer,
      tone: "neutral",
      show: onlyTransfers || type === "TRANSFER",
    },
  ] as const;
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {items
        .filter((item) => item.show)
        .map(({ label, value, tone }) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <dt className="text-muted text-xs">{label}</dt>
            <dd>
              <Amount
                value={fromKurus(value)}
                showSign={label === "Gelir" || label === "Fark"}
                tone={tone}
                className="text-sm font-semibold"
              />
            </dd>
          </div>
        ))}
    </dl>
  );
}

function NoTransactions({ canAdd }: { canAdd: boolean }) {
  return (
    <Card className="flex flex-col items-center gap-1 py-10 text-center">
      <p className="font-medium">Henüz işlem yok</p>
      <p className="text-muted max-w-sm text-sm">
        {canAdd
          ? "İlk gelirini ya da giderini “İşlem ekle” düğmesiyle gir; burada gün gün listelenecek."
          : "Alanın üyeleri işlem girdikçe burada görünecek."}
      </p>
      {canAdd && (
        <Link href="/islemler/ice-aktar" className={buttonClass({ variant: "secondary" }, "mt-3")}>
          Banka ekstresinden aktar
        </Link>
      )}
    </Card>
  );
}

export function TransactionsSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-hidden="true">
      <div className="bg-surface h-control rounded-md" />
      <div className="border-line bg-surface h-96 rounded-lg border" />
    </div>
  );
}
