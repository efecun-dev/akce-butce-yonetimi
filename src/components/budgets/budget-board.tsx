"use client";

import { useState, type ReactNode } from "react";
import { CategoryBadge } from "@/components/categories/category-icon";
import { PlusIcon } from "@/components/icons";
import { withArchiveLabel } from "@/components/transactions/archive-label";
import { Amount, Card, CardDescription, CardHeader, CardTitle, Dialog } from "@/components/ui";
import type { BudgetRow, MonthBudgets } from "@/lib/budgets";
import { cn } from "@/lib/cn";
import type { MonthKey } from "@/lib/month";
import { BudgetForm } from "./budget-form";

type BudgetBoardProps = MonthBudgets & { month: MonthKey; canEdit: boolean };

/** Limiti olan ve olmayan kategoriler; satır limit penceresini açar */
export function BudgetBoard({ budgeted, unbudgeted, total, month, canEdit }: BudgetBoardProps) {
  const [editing, setEditing] = useState<BudgetRow | null>(null);
  const close = () => setEditing(null);
  const showUnbudgeted = canEdit && unbudgeted.length > 0;

  return (
    <div className={cn("grid items-start gap-3", showUnbudgeted && "lg:grid-cols-2")}>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Bütçeler</CardTitle>
            <CardDescription>
              {budgeted.length > 0 ? `${budgeted.length} kategoride limit var` : "Limit yok"}
            </CardDescription>
          </div>
          {budgeted.length > 0 && (
            <p className="text-right">
              <span className="text-muted block text-xs">Aylık toplam</span>
              <Amount value={total} className="text-base font-semibold" />
            </p>
          )}
        </CardHeader>
        {budgeted.length === 0 ? (
          <p className="text-muted py-6 text-center text-sm">
            {canEdit
              ? "Bu ay için limit konmamış. Listeden bir kategori seçip limitini yaz."
              : "Bu ay için limit konmamış. Sahip ya da yönetici koyunca burada görünecek."}
          </p>
        ) : (
          <ul className="flex flex-col">
            {budgeted.map((row) => (
              <li key={row.categoryId} className={cn(row.isNested && "pl-6")}>
                <RowShell onClick={canEdit ? () => setEditing(row) : undefined}>
                  <CategoryName row={row} />
                  <Amount value={row.amount ?? 0} className="text-sm font-semibold" />
                </RowShell>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {showUnbudgeted && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Limiti olmayanlar</CardTitle>
              <CardDescription>Limit koymak için kategoriyi seç</CardDescription>
            </div>
          </CardHeader>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {unbudgeted.map((row) => (
              <li key={row.categoryId} className="min-w-0">
                <RowShell onClick={() => setEditing(row)}>
                  <CategoryName row={row} />
                  <PlusIcon width={16} height={16} className="text-muted shrink-0" />
                </RowShell>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog
        open={editing !== null}
        onClose={close}
        title={editing ? `${editing.name} bütçesi` : "Bütçe"}
      >
        {editing && <BudgetForm row={editing} month={month} onDone={close} />}
      </Dialog>
    </div>
  );
}

/** Tıklanabiliyorsa düğme, değilse düz satır */
function RowShell({ onClick, children }: { onClick?: () => void; children: ReactNode }) {
  if (!onClick) return <div className="flex items-center gap-3 py-1.5">{children}</div>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="hover:bg-surface-2 focus-visible:outline-primary -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2"
    >
      {children}
    </button>
  );
}

function CategoryName({ row }: { row: BudgetRow }) {
  const detail = row.isNested ? `${row.parentName} limitinin içinde` : row.parentName;
  return (
    <>
      <CategoryBadge icon={row.icon} color={row.color} />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-sm font-medium">{withArchiveLabel(row)}</span>
        {detail && <span className="text-muted truncate text-xs">{detail}</span>}
      </span>
    </>
  );
}
