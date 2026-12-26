import { Amount, Card, CardDescription, MonthNav } from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { cn } from "@/lib/cn";
import { formatMoney, formatMonth, formatMonthName, formatShare } from "@/lib/format";
import { chartEndMonth, currentMonth, firstDay, monthHref, parseMonth } from "@/lib/month";
import { describeChange } from "@/lib/month-change";
import { can } from "@/lib/roles";
import {
  getCategorySpending,
  getMonthlyTotals,
  getMonthSummary,
  type MonthSummary,
} from "@/lib/summary";
import { emptyFilters, monthFilter } from "@/lib/transaction-filters";
import { getFilterOptions, listTransactions } from "@/lib/transaction-list";
import { getWorkspaceContext } from "@/lib/workspaces";
import { CategoryBreakdown } from "./category-breakdown";
import { IncomeExpenseChart } from "./income-expense-chart";
import { RecentTransactions } from "./recent-transactions";

const CHART_MONTHS = 6;
const RECENT_COUNT = 6;

type DashboardViewProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Etkin alanın seçilen aydaki özeti */
export async function DashboardView({ searchParams }: DashboardViewProps) {
  const { active } = await getWorkspaceContext();
  const month = parseMonth((await searchParams).ay);
  const [summary, chart, categories, recent, options] = await Promise.all([
    getMonthSummary(active.id, month),
    getMonthlyTotals(active.id, chartEndMonth(month, CHART_MONTHS), CHART_MONTHS),
    getCategorySpending(active.id, month),
    listTransactions(active.id, { ...emptyFilters, ...monthFilter(month) }, RECENT_COUNT),
    getFilterOptions(active.id),
  ]);
  const canWrite = can(active.role, "transactions:write");
  const isEmpty = summary.current.income === 0 && summary.current.expense === 0;

  return (
    <div className="flex flex-col gap-3">
      <MonthNav month={month} hrefFor={(target) => monthHref("/panel", target)} />
      <SummaryCards {...summary} />
      {isEmpty && (
        <Card className="flex flex-col items-center gap-1 py-8 text-center">
          <p className="font-medium">{formatMonth(firstDay(month))} için gelir ya da gider yok</p>
          <p className="text-muted max-w-sm text-sm">
            {canWrite
              ? "“İşlem ekle” ile yazdığın gelir ve giderler burada toplanır."
              : "Gelir ve gider eklendiğinde burada toplanır."}
          </p>
        </Card>
      )}
      {chart.some((m) => m.income > 0 || m.expense > 0) && (
        <IncomeExpenseChart months={chart} selected={month} />
      )}
      {recent.count > 0 && (
        <div className={cn("grid items-start gap-3", categories.length > 0 && "lg:grid-cols-2")}>
          {categories.length > 0 && <CategoryBreakdown categories={categories} month={month} />}
          <RecentTransactions
            transactions={recent.items}
            options={options}
            month={month}
            canEdit={canWrite}
          />
        </div>
      )}
    </div>
  );
}

/** Milyonluk ve kuruşlu tutar dar kartta ikiye bölünmesin diye küçülür */
const amountSize = (kurus: number) =>
  formatMoney(fromKurus(kurus)).length > 10
    ? "text-base leading-8 font-semibold sm:text-amount lg:text-base lg:leading-8 xl:text-amount"
    : "text-amount";

function SummaryCards({ current, previous }: MonthSummary) {
  const change = (key: "income" | "expense") =>
    describeChange({
      current: current[key],
      previous: previous[key],
      previousName: formatMonthName(firstDay(previous.month)),
      isComplete: current.month < currentMonth(),
    });
  const cards = [
    { label: "Gelir", value: current.income, tone: "income", detail: change("income") },
    { label: "Gider", value: current.expense, tone: "expense", detail: change("expense") },
    {
      label: "Net",
      value: current.net,
      tone: current.net < 0 ? "expense" : "neutral",
      detail:
        current.net < 0
          ? "Gider gelirden fazla"
          : current.income > 0
            ? `Gelirin ${formatShare(current.net, current.income)}`
            : "Gelirden gider çıkınca kalan",
    },
    {
      label: "Birikim",
      value: current.saving,
      tone: current.saving < 0 ? "expense" : "neutral",
      detail:
        current.saving < 0
          ? "Birikim hesaplarından çıkan"
          : `Birikim dışında kalan ${formatMoney(fromKurus(current.left))}`,
    },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="min-w-0 p-3.5">
          <CardDescription>{card.label}</CardDescription>
          <Amount
            value={fromKurus(card.value)}
            // Sıfır tutar renk almaz
            tone={card.value === 0 ? "neutral" : card.tone}
            className={cn("mt-0.5 block", amountSize(card.value))}
          />
          <p className="text-muted mt-1 text-xs">{card.detail}</p>
        </Card>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-hidden="true">
      <div className="bg-surface h-control w-60 rounded-md" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="border-line bg-surface h-24 rounded-lg border" />
        ))}
      </div>
      <div className="border-line bg-surface h-72 rounded-lg border" />
    </div>
  );
}
