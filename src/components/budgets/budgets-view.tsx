import Link from "next/link";
import { buttonClass, Card, MonthNav } from "@/components/ui";
import { countCopyableBudgets, listBudgets } from "@/lib/budgets";
import { currentMonth, parseMonth, type MonthKey } from "@/lib/month";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import { BudgetBoard } from "./budget-board";

const hrefFor = (month: MonthKey) =>
  month === currentMonth() ? "/butceler" : `/butceler?ay=${month}`;

type BudgetsViewProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Etkin alanın seçilen aydaki bütçeleri */
export async function BudgetsView({ searchParams }: BudgetsViewProps) {
  const { active } = await getWorkspaceContext();
  const month = parseMonth((await searchParams).ay);
  const canEdit = can(active.role, "settings:write");
  const [budgets, copyable] = await Promise.all([
    listBudgets(active.id, month),
    canEdit ? countCopyableBudgets(active.id, month) : 0,
  ]);

  return (
    <div className="flex flex-col gap-3">
      <MonthNav month={month} hrefFor={hrefFor} />
      {budgets.budgeted.length + budgets.unbudgeted.length === 0 ? (
        <Card className="flex flex-col items-center gap-1 py-10 text-center">
          <p className="font-medium">Gider kategorisi yok</p>
          <p className="text-muted max-w-sm text-sm">
            Aylık limit gider kategorilerine konur. Önce kategorileri oluştur.
          </p>
          <Link href="/kategoriler" className={buttonClass({ variant: "secondary" }, "mt-3")}>
            Kategoriler
          </Link>
        </Card>
      ) : (
        <BudgetBoard
          key={`${active.id}-${month}`}
          {...budgets}
          month={month}
          canEdit={canEdit}
          copyable={copyable}
        />
      )}
    </div>
  );
}

export function BudgetsSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-hidden="true">
      <div className="bg-surface h-control w-60 rounded-md" />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <div className="border-line bg-surface h-96 rounded-lg border" />
        <div className="border-line bg-surface h-64 rounded-lg border" />
      </div>
    </div>
  );
}
