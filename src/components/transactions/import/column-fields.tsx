"use client";

import { Select } from "@/components/ui";
import type { StatementColumns, StatementTable } from "@/lib/statement";

type ColumnFieldsProps = {
  table: StatementTable;
  columns: StatementColumns;
  onColumnsChange: (columns: StatementColumns) => void;
  positiveIsExpense: boolean;
  onPositiveIsExpenseChange: (value: boolean) => void;
};

const NONE = "";
const layoutOptions = [
  { value: "single", label: "Tek sütunda" },
  { value: "split", label: "Çıkan ve giren ayrı" },
];
const signOptions = [
  { value: "income", label: "Gelir" },
  { value: "expense", label: "Gider" },
];

/** Dosyanın hangi sütununun ne olduğu; çoğu zaman kendiliğinden bulunur, burada düzeltilir */
export function ColumnFields({
  table,
  columns,
  onColumnsChange,
  positiveIsExpense,
  onPositiveIsExpenseChange,
}: ColumnFieldsProps) {
  const isSplit = columns.debit !== null || columns.credit !== null;
  const options = table.headers.map((label, index) => ({
    value: String(index),
    label,
    // Aynı adlı ya da adsız sütunlar örnekten ayırt edilir
    description: table.rows.find((row) => row.cells[index])?.cells[index].slice(0, 40),
  }));

  const field = (role: keyof StatementColumns, label: string, optional = false) => (
    <Select
      id={`import-${role}`}
      label={label}
      placeholder="Sütun seç"
      options={optional ? [{ value: NONE, label: "Yok" }, ...options] : options}
      value={columns[role] === null ? NONE : String(columns[role])}
      onValueChange={(value) =>
        onColumnsChange({ ...columns, [role]: value === NONE ? null : Number(value) })
      }
      className="min-w-0"
    />
  );

  function changeLayout(layout: string) {
    const first = columns.amount ?? columns.debit ?? columns.credit ?? 0;
    const next = Math.min(first + 1, table.headers.length - 1);
    onColumnsChange(
      layout === "split"
        ? { ...columns, amount: null, direction: null, debit: first, credit: next }
        : { ...columns, amount: first, debit: null, credit: null },
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {field("date", "Tarih")}
      {field("note", "Açıklama", true)}
      <Select
        id="import-layout"
        label="Tutar düzeni"
        options={layoutOptions}
        value={isSplit ? "split" : "single"}
        onValueChange={changeLayout}
        className="min-w-0"
      />
      {isSplit ? (
        <>
          {field("debit", "Çıkan (borç)", true)}
          {field("credit", "Giren (alacak)", true)}
        </>
      ) : (
        <>
          {field("amount", "Tutar")}
          {field("direction", "Borç/alacak işareti", true)}
          {columns.direction === null && (
            <Select
              id="import-sign"
              label="Artı tutarlar"
              options={signOptions}
              value={positiveIsExpense ? "expense" : "income"}
              onValueChange={(value) => onPositiveIsExpenseChange(value === "expense")}
              className="min-w-0"
            />
          )}
        </>
      )}
    </div>
  );
}
