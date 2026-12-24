"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { checkImport, saveImport } from "@/app/actions/imports";
import { accountTypeIcon } from "@/components/accounts/account-type-icon";
import { FormAlert } from "@/components/auth/form-alert";
import { CategoryIcon } from "@/components/categories/category-icon";
import { TransferIcon } from "@/components/icons";
import {
  Amount,
  Button,
  Card,
  Checkbox,
  Select,
  SelectControl,
  useToast,
  type SelectOption,
} from "@/components/ui";
import { fromKurus } from "@/lib/account-balance";
import { decodeCsv, isPlainText, parseCsv } from "@/lib/csv";
import { IMPORT_MAX, type ImportTarget } from "@/lib/import-schema";
import { noteKey } from "@/lib/import-suggestions";
import {
  readEntries,
  readTable,
  type StatementColumns,
  type StatementTable,
} from "@/lib/statement";
import type { CategoryOption, EntryFormData } from "@/lib/transactions";
import { ColumnFields } from "./column-fields";
import { FileDrop } from "./file-drop";
import { ReviewList, type ReviewRow, type TargetOptions } from "./review-list";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
/** Okunamayan satırların en çok bu kadarının numarası yazılır */
const SHOWN_LINES = 5;

type Source = {
  fileName: string;
  table: StatementTable;
  columns: StatementColumns;
  /** Artı tutarlar gider mi; null ise hesap türünden ve dosyadan anlaşılır */
  positiveIsExpense: boolean | null;
};

const count = (n: number) => n.toLocaleString("tr-TR");

/** Ekstre aktarma: hesap ve dosya seçilir, satırlar gözden geçirilir, seçilenler eklenir */
export function ImportForm({ data }: { data: EntryFormData }) {
  const router = useRouter();
  const toast = useToast();
  const [accountId, setAccountId] = useState(data.defaultAccountId ?? "");
  const [source, setSource] = useState<Source | null>(null);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [skippedLines, setSkippedLines] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [saving, startSave] = useTransition();
  /** Son okuma isteği; art arda değişiklikte eski yanıt yenisinin üstüne yazmasın */
  const latest = useRef(0);

  const options = useMemo(() => targetOptions(data, accountId), [data, accountId]);

  function reset() {
    latest.current++;
    setSource(null);
    setRows([]);
    setSkippedLines([]);
    setError(null);
  }

  /** Dosyayı seçilen hesap ve sütunlarla okur, kayıtlı işlemlerle karşılaştırır */
  function review(next: Source, nextAccountId: string) {
    const request = ++latest.current;
    setSource(next);
    setAccountId(nextAccountId);
    setError(null);
    setRows([]);
    const { entries, skippedLines } = readEntries(
      next.table,
      next.columns,
      isPositiveExpense(next, nextAccountId, data),
    );
    setSkippedLines(skippedLines);
    if (entries.length === 0) {
      setError("Bu sütunlarda işlem bulunamadı. Tarih ve tutar sütunlarını kontrol et.");
      return;
    }
    if (entries.length > IMPORT_MAX) {
      setError(
        `Dosyada ${count(entries.length)} işlem var; bir seferde en fazla ${count(IMPORT_MAX)} işlem aktarılabilir. Ekstreyi daha kısa bir dönem için indir.`,
      );
      return;
    }
    startCheck(async () => {
      const result = await checkImport(
        nextAccountId,
        entries.map(({ date, amount, note }) => ({ date, amount, note })),
      );
      if (request !== latest.current) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRows(
        entries.map((entry, i) => ({
          ...entry,
          ...result.rows[i],
          isIncluded: !result.rows[i].isDuplicate,
        })),
      );
    });
  }

  async function openFile(file: File) {
    reset();
    const request = latest.current;
    if (file.size > MAX_FILE_BYTES) {
      setError("Dosya çok büyük; en fazla 2 MB olabilir.");
      return;
    }
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      setError("Dosya açılamadı. Yeniden seç.");
      return;
    }
    if (request !== latest.current) return;
    if (!isPlainText(bytes)) {
      setError(
        "Bu dosya CSV değil. Excel’de açıp “Farklı kaydet” ile “CSV UTF-8” türünde kaydet, sonra yeniden seç.",
      );
      return;
    }
    const { table, columns } = readTable(parseCsv(decodeCsv(bytes)));
    if (table.headers.length < 2) {
      setError("Dosyada tablo bulunamadı. Tarih, açıklama ve tutar sütunları olmalı.");
      return;
    }
    review({ fileName: file.name, table, columns, positiveIsExpense: null }, accountId);
  }

  const setIncluded = useCallback((line: number, isIncluded: boolean) => {
    setRows((prev) => prev.map((row) => (row.line === line ? { ...row, isIncluded } : row)));
  }, []);

  /** Kategorisi boş olan aynı açıklamalı satırlar da doldurulur */
  const setTarget = useCallback((line: number, target: ImportTarget) => {
    setRows((prev) => {
      const chosen = prev.find((row) => row.line === line);
      if (!chosen) return prev;
      const key = noteKey(chosen.note);
      return prev.map((row) => {
        const isSame =
          key !== "" &&
          row.target === null &&
          row.amount < 0 === chosen.amount < 0 &&
          noteKey(row.note) === key;
        return row.line === line || isSame ? { ...row, target } : row;
      });
    });
  }, []);

  const included = rows.filter((row) => row.isIncluded);
  const missing = included.filter((row) => row.target === null);

  function fillMissing(isExpense: boolean, target: ImportTarget) {
    setRows((prev) =>
      prev.map((row) =>
        row.isIncluded && row.target === null && row.amount < 0 === isExpense
          ? { ...row, target }
          : row,
      ),
    );
  }

  function save() {
    setError(null);
    startSave(async () => {
      const entries = included.flatMap(({ date, amount, note, target }) =>
        target ? [{ date, amount, note, target }] : [],
      );
      const result = await saveImport(accountId, entries);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast(`${count(result.count)} işlem eklendi`);
      reset();
      router.push("/islemler");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-end gap-3">
          <Select
            id="import-account"
            label="Ekstrenin hesabı"
            value={accountId}
            disabled={saving}
            onValueChange={(id) => (source ? review(source, id) : setAccountId(id))}
            options={data.accounts.map((account) => {
              const Icon = accountTypeIcon[account.type];
              return {
                value: account.id,
                label: account.name,
                icon: <Icon width={16} height={16} className="text-muted shrink-0" />,
              };
            })}
            className="w-full min-w-0 sm:w-72"
          />
          {source && (
            <div className="min-h-control flex min-w-0 flex-1 items-center gap-2 text-sm">
              <span className="truncate font-medium">{source.fileName}</span>
              <Button size="sm" variant="ghost" disabled={saving} onClick={reset}>
                Başka dosya
              </Button>
            </div>
          )}
        </div>
        {source ? (
          <fieldset disabled={saving} className="min-w-0">
            <legend className="sr-only">Dosyanın sütunları</legend>
            <ColumnFields
              table={source.table}
              columns={source.columns}
              onColumnsChange={(columns) => review({ ...source, columns }, accountId)}
              positiveIsExpense={isPositiveExpense(source, accountId, data)}
              onPositiveIsExpenseChange={(positiveIsExpense) =>
                review({ ...source, positiveIsExpense }, accountId)
              }
            />
          </fieldset>
        ) : (
          <FileDrop onFile={openFile} />
        )}
        <FormAlert message={error} />
      </Card>

      {checking && rows.length === 0 && (
        <p role="status" className="text-muted py-6 text-center text-sm">
          İşlemler karşılaştırılıyor…
        </p>
      )}

      {rows.length > 0 && (
        <Card>
          <Summary rows={rows} included={included} skippedLines={skippedLines} />
          <div className="mt-3 mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Checkbox
              label="Tümünü seç"
              checked={included.length === rows.length}
              onCheckedChange={(isIncluded) =>
                setRows((prev) => prev.map((row) => ({ ...row, isIncluded })))
              }
            />
            <BulkTarget
              label="Boş giderler"
              count={missing.filter((row) => row.amount < 0).length}
              options={options.expense}
              onChoose={(target) => fillMissing(true, target)}
            />
            <BulkTarget
              label="Boş gelirler"
              count={missing.filter((row) => row.amount > 0).length}
              options={options.income}
              onChoose={(target) => fillMissing(false, target)}
            />
          </div>
          <ReviewList
            rows={rows}
            options={options}
            onIncludeChange={setIncluded}
            onTargetChange={setTarget}
          />
          <div className="bg-surface -mx-4 -mb-4 flex items-center justify-end gap-3 rounded-b-lg px-4 py-3 md:sticky md:bottom-0">
            <p role="status" className="text-muted min-w-0 flex-1 text-sm">
              {included.length === 0
                ? "Aktarılacak işlemleri seç."
                : missing.length > 0 && `${count(missing.length)} işlemin kategorisini seç.`}
            </p>
            <Button
              onClick={save}
              disabled={saving || included.length === 0 || missing.length > 0}
              className="shrink-0"
            >
              {saving ? "Ekleniyor…" : `${count(included.length)} işlemi ekle`}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

/** Kredi kartı ekstresinde harcamalar çoğu zaman artı yazılır; artılar çoğunluktaysa gider sayılır */
function isPositiveExpense(source: Source, accountId: string, data: EntryFormData): boolean {
  const { positiveIsExpense, table, columns } = source;
  if (positiveIsExpense !== null) return positiveIsExpense;
  const account = data.accounts.find((a) => a.id === accountId);
  if (account?.type !== "CREDIT_CARD" || columns.amount === null) return false;
  const { entries } = readEntries(table, columns);
  return entries.filter((entry) => entry.amount > 0).length > entries.length / 2;
}

/** Kategoriler ve transfer için öbür hesaplar */
function targetOptions({ accounts, categories }: EntryFormData, accountId: string): TargetOptions {
  const categoryOptions = (list: CategoryOption[], group: string): SelectOption[] =>
    list.map((c) => ({
      value: `category:${c.id}`,
      label: c.name,
      parentLabel: c.parentName ?? undefined,
      group,
      icon: <CategoryIcon name={c.icon} size={16} color={c.color} />,
    }));
  const transfers = (group: string): SelectOption[] =>
    accounts
      .filter((account) => account.id !== accountId)
      .map((account) => ({
        value: `account:${account.id}`,
        label: account.name,
        group,
        icon: <TransferIcon width={16} height={16} className="text-muted shrink-0" />,
      }));
  return {
    expense: [
      ...categoryOptions(categories.EXPENSE, "Gider kategorisi"),
      ...transfers("Şu hesaba transfer"),
    ],
    income: [
      ...categoryOptions(categories.INCOME, "Gelir kategorisi"),
      ...transfers("Şu hesaptan transfer"),
    ],
  };
}

function Summary({
  rows,
  included,
  skippedLines,
}: {
  rows: ReviewRow[];
  included: ReviewRow[];
  skippedLines: number[];
}) {
  const sum = (list: ReviewRow[]) => list.reduce((total, row) => total + row.amount, 0);
  const incoming = sum(included.filter((row) => row.amount > 0));
  const outgoing = sum(included.filter((row) => row.amount < 0));
  const duplicates = rows.filter((row) => row.isDuplicate).length;
  const hidden = skippedLines.length - SHOWN_LINES;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-base font-semibold">
          {count(rows.length)} işlem bulundu, {count(included.length)} seçili
        </h2>
        <dl className="flex gap-4 text-sm">
          <div className="flex items-baseline gap-1.5">
            <dt className="text-muted text-xs">Giren</dt>
            <dd>
              <Amount
                value={fromKurus(incoming)}
                showSign={incoming > 0}
                tone={incoming > 0 ? "income" : "neutral"}
                className="font-semibold"
              />
            </dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-muted text-xs">Çıkan</dt>
            <dd>
              <Amount value={fromKurus(outgoing)} className="font-semibold" />
            </dd>
          </div>
        </dl>
      </div>
      {(duplicates > 0 || skippedLines.length > 0) && (
        <p className="text-muted mt-1 text-xs">
          {duplicates > 0 &&
            `${count(duplicates)} işlem aynı gün ve tutarda zaten kayıtlı olduğu için seçilmedi. `}
          {skippedLines.length > 0 &&
            `Tarihi ya da tutarı okunamayan ${count(skippedLines.length)} satır atlandı (satır ${skippedLines
              .slice(0, SHOWN_LINES)
              .join(", ")}${hidden > 0 ? ` ve ${count(hidden)} satır daha` : ""}).`}
        </p>
      )}
    </>
  );
}

/** Kategorisi boş satırların hepsine aynı kategoriyi verir */
function BulkTarget({
  label,
  count: missingCount,
  options,
  onChoose,
}: {
  label: string;
  count: number;
  options: SelectOption[];
  onChoose: (target: ImportTarget) => void;
}) {
  if (missingCount === 0) return null;
  const text = `${label} (${count(missingCount)})`;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted">{text}</span>
      <SelectControl
        size="sm"
        aria-label={`${text} için kategori`}
        placeholder="Hepsine kategori ver"
        options={options}
        value=""
        onValueChange={(value) => onChoose(value as ImportTarget)}
        className="w-48"
      />
    </div>
  );
}
