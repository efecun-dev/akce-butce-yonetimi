import { addDays, addMonths, isDateKey, todayKey, type DateKey } from "@/lib/calendar";
import { currentMonth, firstDay, type MonthKey } from "@/lib/month";
import { MIN_DATE, maxDate } from "@/lib/transaction-schema";

/** İşlem listesinin filtreleri. Adreste durur: sayfa yenilenince, geri dönünce ve paylaşınca korunur. */
export type TransactionFilters = {
  search: string;
  period: Period | null;
  /** Yalnızca "ozel" dönemde dolu */
  from: DateKey | null;
  to: DateKey | null;
  type: "EXPENSE" | "INCOME" | "TRANSFER" | null;
  accountId: string | null;
  categoryId: string | null;
  /** 1'den başlar */
  page: number;
};

export const periods = {
  "bu-ay": "Bu ay",
  "gecen-ay": "Geçen ay",
  "son-30-gun": "Son 30 gün",
  "bu-yil": "Bu yıl",
  "gecen-yil": "Geçen yıl",
  ozel: "Tarih aralığı",
} as const;
export type Period = keyof typeof periods;

/** Adresteki değer → işlem türü */
export const typeParams = {
  gider: { value: "EXPENSE", label: "Gider" },
  gelir: { value: "INCOME", label: "Gelir" },
  transfer: { value: "TRANSFER", label: "Transfer" },
} as const;

export const SEARCH_MAX = 100;

export const emptyFilters: TransactionFilters = {
  search: "",
  period: null,
  from: null,
  to: null,
  type: null,
  accountId: null,
  categoryId: null,
  page: 1,
};

type Params = Record<string, string | string[] | undefined>;

const isPeriod = (value: string): value is Period => Object.hasOwn(periods, value);
const isTypeParam = (value: string): value is keyof typeof typeParams =>
  Object.hasOwn(typeParams, value);

/** Adresteki değerleri okur; elle bozulmuş ya da tanınmayan değerler yok sayılır */
export function parseFilters(params: Params): TransactionFilters {
  const text = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const day = (key: string) => {
    const value = text(key);
    return isDateKey(value) && value >= MIN_DATE && value <= maxDate() ? value : null;
  };

  const period = text("donem");
  const type = text("tur");
  const page = Number(text("sayfa"));
  return {
    search: text("ara").slice(0, SEARCH_MAX),
    ...(isPeriod(period) && period !== "ozel"
      ? { period, from: null, to: null }
      : customRange(period === "ozel", day("bas"), day("son"))),
    type: isTypeParam(type) ? typeParams[type].value : null,
    accountId: text("hesap") || null,
    categoryId: type === "transfer" ? null : text("kategori") || null,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

function customRange(isCustom: boolean, a: DateKey | null, b: DateKey | null) {
  if (!isCustom || !a || !b) return { period: null, from: null, to: null };
  return { period: "ozel" as const, from: a < b ? a : b, to: a < b ? b : a };
}

/** Filtrelerin adresi; varsayılan değerler yazılmaz */
export function filtersHref(filters: TransactionFilters): string {
  const type = Object.entries(typeParams).find(([, { value }]) => value === filters.type);
  const params = new URLSearchParams();
  const set = (key: string, value: string | null | undefined) => value && params.set(key, value);
  set("ara", filters.search.trim());
  set("donem", filters.period);
  set("bas", filters.from);
  set("son", filters.to);
  set("tur", type?.[0]);
  set("hesap", filters.accountId);
  set("kategori", filters.categoryId);
  if (filters.page > 1) set("sayfa", String(filters.page));
  const query = params.toString();
  return query ? `/islemler?${query}` : "/islemler";
}

/** Dönemin ilk ve son günü (ikisi de dahil); dönem seçili değilse null */
export function periodRange(
  { period, from, to }: Pick<TransactionFilters, "period" | "from" | "to">,
  today: DateKey = todayKey(),
): { from: DateKey; to: DateKey } | null {
  const monthStart = `${today.slice(0, 7)}-01`;
  const year = Number(today.slice(0, 4));
  const month = (first: DateKey) => ({ from: first, to: addDays(addMonths(first, 1), -1) });
  switch (period) {
    case "bu-ay":
      return month(monthStart);
    case "gecen-ay":
      return month(addMonths(monthStart, -1));
    case "son-30-gun":
      return { from: addDays(today, -29), to: today };
    case "bu-yil":
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    case "gecen-yil":
      return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
    case "ozel":
      return from && to ? { from, to } : null;
    default:
      return null;
  }
}

/** Yalnızca verilen ayın işlemleri: içinde bulunulan ay "Bu ay", öbürleri tarih aralığı olur */
export function monthFilter(month: MonthKey): Pick<TransactionFilters, "period" | "from" | "to"> {
  if (month === currentMonth()) return { period: "bu-ay", from: null, to: null };
  const from = firstDay(month);
  const lastDay = addDays(addMonths(from, 1), -1);
  const max = maxDate();
  // İşlem girilemeyecek kadar ileri gün aralığı geçersiz kılar
  return { period: "ozel", from, to: lastDay < max ? lastDay : max };
}

/** Arama dışındaki açık filtre sayısı (mobildeki düğmede görünür) */
export function countFilters({ period, type, accountId, categoryId }: TransactionFilters): number {
  return [period, type, accountId, categoryId].filter(Boolean).length;
}
