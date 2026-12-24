/** Banka ekstresi tablosundan işlemleri okur: sütunları tanır, tarih ve tutar biçimlerini çözer. */
import { MAX_KURUS, toKurus } from "@/lib/account-balance";
import { isDateKey, type DateKey } from "@/lib/calendar";
import type { CsvRow } from "@/lib/csv";
import { foldText } from "@/lib/fold-text";
import { maxDate, MIN_DATE, NOTE_MAX } from "@/lib/transaction-schema";

export type StatementEntry = {
  /** Dosyadaki satır numarası */
  line: number;
  date: DateKey;
  /** Kuruş; hesaptan çıkan para eksi, giren artı */
  amount: number;
  note: string | null;
};

/** Sütun numaraları; olmayan sütun null */
export type StatementColumns = {
  date: number | null;
  note: number | null;
  /** İşaretli tek tutar sütunu; null ise çıkan ve giren ayrı sütunlardadır */
  amount: number | null;
  /** Çıkan para (borç) */
  debit: number | null;
  /** Giren para (alacak) */
  credit: number | null;
  /** Tutarın yönünü "B" ya da "A" diye yazan sütun */
  direction: number | null;
};

export type StatementTable = {
  /** Sütun adları; başlık satırı yoksa "1. sütun" */
  headers: string[];
  rows: CsvRow[];
};

/** Başlıktan önce banka adı, IBAN ve dönem gibi satırlar olabilir */
const HEADER_SEARCH_ROWS = 40;
const SAMPLE_ROWS = 50;

const roles = ["date", "note", "amount", "debit", "credit", "direction"] as const;
type Role = (typeof roles)[number];

/** Aynı rol birden çok sütuna uyarsa listede önce gelen kalıp seçilir */
const headerPatterns: Record<Role, RegExp[]> = {
  date: [/^(islem )?tarih/, /tarih(?!.*valor)/, /\bdate\b/],
  note: [/aciklama/, /description|details?\b/, /detay/, /^islem( adi| turu| tipi)?$/],
  amount: [/^(islem )?tutar/, /tutar|meblag/, /\bamount\b/],
  debit: [/^borc/, /borc|cikan|\bdebit\b/],
  credit: [/^alacak/, /alacak|giren|\bcredit\b/],
  direction: [/borc.*alacak|^b ?\/ ?a$|debit.*credit/],
};

function matchHeader(cells: string[]): StatementColumns {
  const names = cells.map((cell) => foldText(cell).replace(/\s+/g, " "));
  const isDirection = (name: string) => headerPatterns.direction.some((p) => p.test(name));
  const find = (role: Role) => {
    for (const pattern of headerPatterns[role]) {
      const index = names.findIndex(
        (name) =>
          pattern.test(name) &&
          !/bakiye|balance/.test(name) &&
          (role === "direction" || !isDirection(name)),
      );
      if (index >= 0) return index;
    }
    return null;
  };
  return Object.fromEntries(roles.map((role) => [role, find(role)])) as StatementColumns;
}

const hasAmount = (c: StatementColumns) => c.amount !== null || (c.debit ?? c.credit) !== null;

/** Başlık satırını bulup sütunları tanır; başlık yoksa hücrelerin içeriğine bakar */
export function readTable(rows: CsvRow[]): { table: StatementTable; columns: StatementColumns } {
  const headerIndex = rows.slice(0, HEADER_SEARCH_ROWS).findIndex(({ cells }) => {
    const found = matchHeader(cells);
    return found.date !== null && hasAmount(found) && !cells.some((cell) => parseDate(cell));
  });
  const body = rows.slice(headerIndex + 1);
  const width = Math.max(0, ...body.slice(0, SAMPLE_ROWS).map((row) => row.cells.length));
  const names = rows[headerIndex]?.cells ?? [];
  const table = {
    headers: Array.from({ length: width }, (_, i) => names[i] || `${i + 1}. sütun`),
    rows: body,
  };
  if (headerIndex < 0) return { table, columns: guessColumns(table) };

  const columns = matchHeader(names);
  // Çıkan ve giren ayrı verilmişse onlar kesindir; yalnızca biri varsa tek tutar sütunu kullanılır
  if (columns.debit !== null && columns.credit !== null) {
    return { table, columns: { ...columns, amount: null, direction: null } };
  }
  return {
    table,
    columns:
      columns.amount !== null
        ? { ...columns, debit: null, credit: null }
        : { ...columns, direction: null },
  };
}

function guessColumns({ headers, rows }: StatementTable): StatementColumns {
  const sample = rows.slice(0, SAMPLE_ROWS);
  /** Koşula en çok uyan sütun; eşitlikte soldaki. Hiçbiri uymuyorsa null */
  const best = (score: (cell: string) => number, skip: (number | null)[] = []) => {
    const scores = headers.map((_, i) =>
      skip.includes(i) ? 0 : sample.reduce((sum, row) => sum + score(row.cells[i] ?? ""), 0),
    );
    const max = Math.max(0, ...scores);
    return max > 0 ? scores.indexOf(max) : null;
  };
  const date = best((cell) => (parseDate(cell) ? 1 : 0));
  // Kuruşu yazılı sayı aranır; fiş ve referans numaraları tutar sanılmasın
  const isAmount = (cell: string) => /[.,]\d{2}\D*$/.test(cell) && parseAmount(cell) !== null;
  const amount = best((cell) => (isAmount(cell) ? 1 : 0), [date]);
  const note = best((cell) => cell.replace(/[^\p{L}]/gu, "").length, [date, amount]);
  return { date, note, amount, debit: null, credit: null, direction: null };
}

export type StatementResult = {
  entries: StatementEntry[];
  /** Tarihi ya da tutarı okunamayan satırların numaraları (toplam satırı gibi) */
  skippedLines: number[];
};

/** positiveIsExpense: kredi kartı ekstrelerinde harcamalar artı yazılır */
export function readEntries(
  { rows }: StatementTable,
  columns: StatementColumns,
  positiveIsExpense = false,
): StatementResult {
  const cellOf = (row: CsvRow, column: number | null) =>
    column === null ? "" : (row.cells[column] ?? "");
  const monthFirst = isMonthFirst(rows.map((row) => cellOf(row, columns.date)));
  const last = maxDate();

  const entries: StatementEntry[] = [];
  const skippedLines: number[] = [];
  for (const row of rows) {
    const date = parseDate(cellOf(row, columns.date), monthFirst);
    const amount = readAmount(
      (role) => cellOf(row, columns[role]),
      columns.amount !== null,
      positiveIsExpense,
    );
    const isValid =
      date !== null &&
      date >= MIN_DATE &&
      date <= last &&
      amount !== null &&
      amount !== 0 &&
      Math.abs(amount) <= MAX_KURUS;
    if (!isValid) {
      skippedLines.push(row.line);
      continue;
    }
    const note = cellOf(row, columns.note).replace(/\s+/g, " ").slice(0, NOTE_MAX).trim();
    entries.push({ line: row.line, date, amount, note: note || null });
  }
  return { entries, skippedLines };
}

function readAmount(
  cell: (role: "amount" | "debit" | "credit" | "direction") => string,
  isSingle: boolean,
  positiveIsExpense: boolean,
): number | null {
  if (!isSingle) {
    const debit = parseAmount(cell("debit"));
    const credit = parseAmount(cell("credit"));
    if (debit === null && credit === null) return null;
    return Math.abs(credit ?? 0) - Math.abs(debit ?? 0);
  }
  const amount = parseAmount(cell("amount"));
  if (amount === null) return null;
  const direction = foldText(cell("direction"));
  if (/^(b|d|-)/.test(direction)) return -Math.abs(amount);
  if (/^(a|c|\+)/.test(direction)) return Math.abs(amount);
  return positiveIsExpense ? -amount : amount;
}

/** "1.250,50", "-1,250.50 TL", "1250.5", "(50,00)" ve "50,00-" yazımlarını kuruşa çevirir */
export function parseAmount(text: string): number | null {
  let s = text
    .replace(/[\s₺']/g, "")
    .replace(/[−–]/g, "-")
    .replace(/^(TL|TRY)|(TL|TRY)$/gi, "");
  let negative = false;
  if (/^\(.+\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  const sign = /^([+-])|([+-])$/.exec(s);
  if (sign) {
    negative ||= sign[0] === "-";
    s = sign[1] ? s.slice(1) : s.slice(0, -1);
  }
  const match =
    // Binlik ayraçlı, kuruşu isteğe bağlı: 1.250,50 ya da 1,250.50
    /^(\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(s) ??
    /^(\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/.exec(s) ??
    /^(\d+)(?:[.,](\d{1,2}))?$/.exec(s);
  if (!match) return null;
  const value = Number(`${match[1].replace(/[.,]/g, "")}.${match[2] ?? "0"}`);
  if (value > MAX_KURUS / 100) return null;
  const kurus = toKurus(value);
  return negative && kurus !== 0 ? -kurus : kurus;
}

const monthNames = [
  ["oca", "jan"],
  ["sub", "feb"],
  ["mar"],
  ["nis", "apr"],
  ["may"],
  ["haz", "jun"],
  ["tem", "jul"],
  ["agu", "aug"],
  ["eyl", "sep"],
  ["eki", "oct"],
  ["kas", "nov"],
  ["ara", "dec"],
];

/** "24.12.2026", "24/12/26 14:05", "2026-12-24", "20261224" ve "24 Aralık 2026" yazımlarını okur */
export function parseDate(text: string, monthFirst = false): DateKey | null {
  const s = foldText(text.trim());
  const key = (year: string, month: string | number, day: string) => {
    const full = year.length === 2 ? `20${year}` : year;
    const value = `${full}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
    return isDateKey(value) ? value : null;
  };
  const iso =
    /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:\D.*)?$/.exec(s) ?? /^(20\d{2})(\d{2})(\d{2})$/.exec(s);
  if (iso) return key(iso[1], iso[2], iso[3]);
  const local = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?:\D.*)?$/.exec(s);
  if (local) {
    const [, first, second, year] = local;
    return monthFirst ? key(year, first, second) : key(year, second, first);
  }
  const named = /^(\d{1,2})[ .-]+([a-z]{3,})[ .-]+(\d{4})(?:\D.*)?$/.exec(s);
  if (!named) return null;
  const month = monthNames.findIndex((names) => names.includes(named[2].slice(0, 3)));
  return month < 0 ? null : key(named[3], month + 1, named[1]);
}

/** Gün önce okununca geçersiz, ay önce okununca geçerli tarih varsa sütun Amerikan biçimindedir */
const isMonthFirst = (cells: string[]) =>
  cells.some((cell) => !parseDate(cell) && parseDate(cell, true)) &&
  cells.every((cell) => !parseDate(cell) || parseDate(cell, true));
