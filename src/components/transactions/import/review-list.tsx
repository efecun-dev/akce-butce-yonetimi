"use client";

import { memo } from "react";
import { Amount, Badge, Checkbox, SelectControl, type SelectOption } from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { ImportTarget } from "@/lib/import-schema";
import type { StatementEntry } from "@/lib/statement";

export type ReviewRow = StatementEntry & {
  isDuplicate: boolean;
  isIncluded: boolean;
  target: ImportTarget | null;
};

export type TargetOptions = { expense: SelectOption[]; income: SelectOption[] };

type ReviewListProps = {
  rows: ReviewRow[];
  options: TargetOptions;
  onIncludeChange: (line: number, isIncluded: boolean) => void;
  onTargetChange: (line: number, target: ImportTarget) => void;
};

/** Aktarılacak satırlar: seçim kutusu, tarih, açıklama, kategori ve tutar */
export function ReviewList({ rows, options, onIncludeChange, onTargetChange }: ReviewListProps) {
  return (
    <ul className="divide-line border-line divide-y border-y">
      {rows.map((row) => (
        <ReviewItem
          key={row.line}
          row={row}
          options={row.amount < 0 ? options.expense : options.income}
          onIncludeChange={onIncludeChange}
          onTargetChange={onTargetChange}
        />
      ))}
    </ul>
  );
}

type ReviewItemProps = Pick<ReviewListProps, "onIncludeChange" | "onTargetChange"> & {
  row: ReviewRow;
  options: SelectOption[];
};

/** Yüzlerce satırda bir seçim yalnızca kendi satırını yeniden çizsin */
const ReviewItem = memo(function ReviewItem({
  row,
  options,
  onIncludeChange,
  onTargetChange,
}: ReviewItemProps) {
  const { line, date, note, amount, target, isDuplicate, isIncluded } = row;
  const name = note ?? "Açıklama yok";
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1.5 md:grid-cols-[auto_5.5rem_minmax(0,1fr)_15rem_7.5rem]">
      <Checkbox
        label={`Aktar: ${name}, ${formatDate(date)}`}
        hideLabel
        checked={isIncluded}
        onCheckedChange={(checked) => onIncludeChange(line, checked)}
        className="row-span-2 self-start md:row-span-1 md:self-center"
      />
      <span className="text-muted hidden text-xs md:block">{formatDate(date)}</span>
      <span className={cn("min-w-0 leading-tight", !isIncluded && "opacity-60")}>
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-sm", note ? "font-medium" : "text-muted")}>
            {name}
          </span>
          {isDuplicate && (
            <Badge tone="warn" className="shrink-0">
              Zaten kayıtlı
            </Badge>
          )}
        </span>
        <span className="text-muted text-xs md:hidden">{formatDate(date)}</span>
      </span>
      <Amount
        value={fromKurus(amount)}
        showSign={amount > 0}
        tone={amount > 0 ? "income" : "neutral"}
        className={cn(
          "text-right text-sm font-semibold md:order-last",
          !isIncluded && "opacity-60",
        )}
      />
      <SelectControl
        size="sm"
        aria-label={`Kategori: ${name}`}
        placeholder="Kategori seç"
        options={options}
        value={target ?? ""}
        disabled={!isIncluded}
        onValueChange={(value) => onTargetChange(line, value as ImportTarget)}
        className={cn(
          "col-span-2 col-start-2 md:col-span-1 md:col-start-auto",
          isIncluded && !target && "border-warn/60",
        )}
      />
    </li>
  );
});
