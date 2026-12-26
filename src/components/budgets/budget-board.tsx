"use client";

import { useState, type ReactNode } from "react";
import { CategoryBadge } from "@/components/categories/category-icon";
import { AlertIcon, PlusIcon } from "@/components/icons";
import { withArchiveLabel } from "@/components/transactions/archive-label";
import {
  Amount,
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  ProgressBar,
} from "@/components/ui";
import type { BudgetRow, MonthBudgets } from "@/lib/budgets";
import { fromKurus, toKurus } from "@/lib/account-balance";
import type { BudgetStatus } from "@/lib/budget-status";
import { cn } from "@/lib/cn";
import { formatMoney, formatPercent } from "@/lib/format";
import type { MonthKey } from "@/lib/month";
import { BudgetForm } from "./budget-form";
import { CopyBudgets } from "./copy-budgets";

type BudgetBoardProps = MonthBudgets & {
  month: MonthKey;
  canEdit: boolean;
  /** Önceki aydan kopyalanabilecek limit sayısı */
  copyable: number;
};

/** Limiti olan ve olmayan kategoriler; satır limit penceresini açar */
export function BudgetBoard({
  budgeted,
  unbudgeted,
  total,
  totalSpent,
  month,
  canEdit,
  copyable,
}: BudgetBoardProps) {
  const [editing, setEditing] = useState<BudgetRow | null>(null);
  const close = () => setEditing(null);
  const countOf = (status: BudgetStatus) => budgeted.filter((r) => r.status === status).length;
  const over = countOf("over");
  const near = countOf("near");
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
          <div className="flex shrink-0 gap-1.5 self-start">
            {over > 0 && <Badge tone="error">{over} limit aşıldı</Badge>}
            {near > 0 && <Badge tone="warn">{near} limite yaklaşıldı</Badge>}
          </div>
        </CardHeader>
        {budgeted.length > 0 && (
          <div className="border-line mb-2 border-b pb-3">
            <BudgetProgress
              label="Toplam"
              spent={totalSpent}
              limit={total}
              status={toKurus(totalSpent) > toKurus(total) ? "over" : "ok"}
              isLarge
            />
          </div>
        )}
        {budgeted.length === 0 ? (
          <p className="text-muted py-6 text-center text-sm">
            {canEdit
              ? copyable > 0
                ? "Bu ay için limit konmamış. Önceki aydan kopyala ya da listeden kategori seç."
                : "Bu ay için limit konmamış. Listeden bir kategori seçip limitini yaz."
              : "Bu ay için limit konmamış. Sahip ya da yönetici koyunca burada görünecek."}
          </p>
        ) : (
          <ul className="flex flex-col">
            {budgeted.map((row) => (
              <li key={row.categoryId} className={cn(row.isNested && "pl-6")}>
                <RowShell onClick={canEdit ? () => setEditing(row) : undefined}>
                  <CategoryBadge icon={row.icon} color={row.color} />
                  <BudgetProgress
                    label={withArchiveLabel(row)}
                    detail={row.isNested ? `${row.parentName} limitinin içinde` : row.parentName}
                    spent={row.spent}
                    limit={row.amount ?? "0"}
                    status={row.status}
                  />
                </RowShell>
              </li>
            ))}
          </ul>
        )}
        {copyable > 0 && (
          <CopyBudgets month={month} count={copyable} isEmpty={budgeted.length === 0} />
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
                  <CategoryBadge icon={row.icon} color={row.color} />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="truncate text-sm font-medium">{row.name}</span>
                    <span className="text-muted truncate text-xs">
                      {[
                        row.parentName,
                        Number(row.spent) > 0 && `${formatMoney(row.spent)} harcandı`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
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

const statusClass: Record<BudgetStatus, string> = {
  ok: "",
  near: "text-warn font-medium",
  over: "text-error font-medium",
};

type BudgetProgressProps = {
  label: string;
  /** Adın yanında küçük açıklama: üst kategori */
  detail?: string | null;
  spent: string;
  limit: string;
  status: BudgetStatus;
  isLarge?: boolean;
};

/** Ad, harcanan / limit, çubuk ve kalan (ya da aşılan) tutar */
function BudgetProgress({ label, detail, spent, limit, status, isLarge }: BudgetProgressProps) {
  const left = toKurus(limit) - toKurus(spent);
  const ratio = toKurus(spent) / toKurus(limit);
  // Yuvarlanınca %100 görünüp hâlâ kalan varmış gibi olmasın
  const percent = formatPercent(Math.floor(ratio * 100) / 100, 0);
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium">
          {label}
          {detail && <span className="text-muted text-xs font-normal"> · {detail}</span>}
        </span>
        <span className="text-muted shrink-0 text-xs">
          <Amount
            value={spent}
            className={cn("text-text font-semibold", isLarge ? "text-base" : "text-sm")}
          />{" "}
          / <Amount value={limit} />
        </span>
      </span>
      <ProgressBar ratio={ratio} status={status} />
      <span className="text-muted flex justify-between gap-3 text-xs">
        <span>{percent} harcandı</span>
        <span className={cn("flex items-center gap-1", statusClass[status])}>
          {status !== "ok" && <AlertIcon width={13} height={13} />}
          {left < 0
            ? `${formatMoney(fromKurus(-left))} aşıldı`
            : left === 0
              ? "Limit doldu"
              : `${formatMoney(fromKurus(left))} kaldı`}
        </span>
      </span>
    </span>
  );
}
