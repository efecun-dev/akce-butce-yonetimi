import Link from "next/link";
import { CategoryBadge } from "@/components/categories/category-icon";
import { Amount, Card, CardDescription, CardHeader, CardTitle, iconTint } from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { formatShare } from "@/lib/format";
import type { MonthKey } from "@/lib/month";
import type { CategoryTotal } from "@/lib/summary";
import { emptyFilters, filtersHref, monthFilter } from "@/lib/transaction-filters";

const MAX_ROWS = 7;

type CategoryBreakdownProps = {
  /** Çoktan aza */
  categories: CategoryTotal[];
  month: MonthKey;
};

/** Ayın giderinin kategorilere dağılımı. Satır, kategorinin o aydaki işlemlerini açar. */
export function CategoryBreakdown({ categories, month }: CategoryBreakdownProps) {
  const total = sum(categories);
  // Sona tek kategorilik "kalan" satırı düşmesin
  const shown = categories.length > MAX_ROWS ? categories.slice(0, MAX_ROWS - 1) : categories;
  const rest = categories.slice(shown.length);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <div>
          <CardTitle>Kategorilere göre gider</CardTitle>
          <CardDescription>
            {categories.length} kategoride <Amount value={fromKurus(total)} />
          </CardDescription>
        </div>
      </CardHeader>
      <ul className="flex flex-col">
        {shown.map((category) => (
          <li key={category.id}>
            <Link
              href={filtersHref({
                ...emptyFilters,
                ...monthFilter(month),
                categoryId: category.id,
              })}
              className="hover:bg-surface-2 focus-visible:outline-primary -mx-2 flex items-center gap-3 rounded-md px-2 py-2 transition-colors focus-visible:outline-2"
            >
              <CategoryShare {...category} total={total} />
            </Link>
          </li>
        ))}
        {rest.length > 0 && (
          <li className="flex items-center gap-3 py-2">
            <CategoryShare
              name={`Kalan ${rest.length} kategori`}
              icon="diger"
              color={null}
              amount={sum(rest)}
              total={total}
            />
          </li>
        )}
      </ul>
    </Card>
  );
}

const sum = (categories: CategoryTotal[]) => categories.reduce((n, c) => n + c.amount, 0);

type CategoryShareProps = Omit<CategoryTotal, "id"> & { total: number };

/** Ad, tutar, giderdeki payı ve payı kadar dolu çubuk */
function CategoryShare({ name, icon, color, amount, total }: CategoryShareProps) {
  return (
    <>
      <CategoryBadge icon={icon} color={color} />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline justify-between gap-3 text-sm">
          <span className="min-w-0 truncate font-medium">{name}</span>
          <span className="shrink-0">
            <Amount value={fromKurus(amount)} className="font-semibold" />{" "}
            <span className="text-muted inline-block min-w-12 text-right text-xs">
              {formatShare(amount, total)}
            </span>
          </span>
        </span>
        <span aria-hidden="true" className="bg-surface-2 block h-1.5 overflow-hidden rounded-full">
          <span
            className="block h-full rounded-full"
            style={{
              width: `max(${(amount / total) * 100}%, 0.375rem)`,
              backgroundColor: iconTint(color).color,
            }}
          />
        </span>
      </span>
    </>
  );
}
