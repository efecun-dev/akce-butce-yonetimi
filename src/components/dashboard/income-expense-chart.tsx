import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { axisTicks } from "@/lib/chart-scale";
import { cn } from "@/lib/cn";
import { formatMoney, formatMonth, formatMonthName } from "@/lib/format";
import { firstDay, monthHref, type MonthKey } from "@/lib/month";
import type { MonthTotals } from "@/lib/summary";

const series = [
  { key: "income", label: "Gelir", color: "bg-bar-income" },
  { key: "expense", label: "Gider", color: "bg-bar-expense" },
] as const;

const money = (kurus: number) => formatMoney(fromKurus(kurus));

type IncomeExpenseChartProps = {
  /** Eskiden yeniye */
  months: MonthTotals[];
  /** Kartlarda gösterilen ay */
  selected: MonthKey;
};

/** Ay ay gelir ve gider çubukları. Aya tıklayınca özet o aya geçer. */
export function IncomeExpenseChart({ months, selected }: IncomeExpenseChartProps) {
  const ticks = axisTicks(Math.max(...months.flatMap((m) => [m.income, m.expense])) / 100);
  const top = ticks[ticks.length - 1];
  // "₺50 B" milyar sanılmasın: "₺50 bin"
  const tickLabel = (tick: number) =>
    formatMoney(tick, { compact: top >= 10_000 }).replace(/B$/, "bin");

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <div>
          <CardTitle>Gelir ve gider</CardTitle>
          <CardDescription>
            {formatMonth(firstDay(months[0].month))} –{" "}
            {formatMonth(firstDay(months[months.length - 1].month))}
          </CardDescription>
        </div>
        <ul className="text-muted flex gap-4 text-xs">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cn("size-2.5 rounded-[3px]", s.color)} />
              {s.label}
            </li>
          ))}
        </ul>
      </CardHeader>

      <div className="flex gap-2 pt-2">
        <div aria-hidden="true" className="text-muted flex h-44 flex-col-reverse justify-between">
          {ticks.map((tick) => (
            <span key={tick} className="flex h-0 items-center justify-end text-xs">
              {tickLabel(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 flex h-44 flex-col justify-between"
          >
            {ticks.map((tick) => (
              <span key={tick} className="bg-line -mb-px h-px" />
            ))}
          </div>
          <ul aria-label="Aylar" className="relative flex">
            {months.map((totals, index) => (
              <MonthColumn
                key={totals.month}
                totals={totals}
                top={top}
                isSelected={totals.month === selected}
                // Kenardaki ayların kutusu kartın dışına taşmasın
                tooltipSide={
                  index === 0 ? "left" : index === months.length - 1 ? "right" : "center"
                }
              />
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

const tooltipPosition = {
  left: "left-0",
  center: "left-1/2 -translate-x-1/2",
  right: "right-0",
};

type MonthColumnProps = {
  totals: MonthTotals;
  top: number;
  isSelected: boolean;
  tooltipSide: keyof typeof tooltipPosition;
};

function MonthColumn({ totals, top, isSelected, tooltipSide }: MonthColumnProps) {
  const day = firstDay(totals.month);
  return (
    <li className="group relative min-w-0 flex-1">
      <Link
        href={monthHref("/panel", totals.month)}
        scroll={false}
        aria-current={isSelected ? "true" : undefined}
        aria-label={`${formatMonth(day)}: gelir ${money(totals.income)}, gider ${money(totals.expense)}, net ${money(totals.net)}`}
        className="focus-visible:outline-primary block rounded-md focus-visible:outline-2"
      >
        <span
          className={cn(
            "group-hover:bg-text/5 flex h-44 items-end justify-center gap-0.5 rounded-t-md transition-colors",
            isSelected && "bg-text/5",
          )}
        >
          {series.map((s) => (
            <span
              key={s.key}
              className={cn("w-[30%] max-w-6 rounded-t", s.color)}
              style={{
                height: `${totals[s.key] / top}%`,
                // Az da olsa tutar varsa çubuk görünsün
                minHeight: totals[s.key] > 0 ? 2 : 0,
              }}
            />
          ))}
        </span>
        <span
          className={cn(
            "group-hover:text-text block pt-1.5 text-center text-xs",
            isSelected ? "text-text font-semibold" : "text-muted",
          )}
        >
          {formatMonthName(day, "short")}
        </span>
      </Link>

      {/* Aynı bilgi bağlantının adında da var */}
      <div
        aria-hidden="true"
        className={cn(
          "border-line bg-surface-2 pointer-events-none invisible absolute bottom-full z-10 mb-1 rounded-md border px-3 py-2 text-xs whitespace-nowrap opacity-0 shadow-lg transition-opacity",
          "group-hover:visible group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100",
          tooltipPosition[tooltipSide],
        )}
      >
        <p className="text-muted mb-1">{formatMonth(day)}</p>
        {series.map((s) => (
          <TooltipRow key={s.key} label={s.label} value={totals[s.key]} color={s.color} />
        ))}
        <TooltipRow label="Net" value={totals.net} />
      </div>
    </li>
  );
}

function TooltipRow({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <p className="flex items-center gap-2 leading-5">
      <span className={cn("h-0.5 w-3 rounded-full", color)} />
      <span className="text-muted">{label}</span>
      <span className="ml-auto pl-3 font-semibold">{money(value)}</span>
    </p>
  );
}
