import { addMonths, isDateKey, todayKey, type DateKey } from "@/lib/calendar";
import { maxDate, MIN_DATE } from "@/lib/transaction-schema";

/** Takvim ayı: "2026-12" */
export type MonthKey = string;

export const monthOf = (day: DateKey): MonthKey => day.slice(0, 7);
export const currentMonth = (): MonthKey => monthOf(todayKey());
export const firstDay = (month: MonthKey): DateKey => `${month}-01`;
export const shiftMonth = (month: MonthKey, months: number): MonthKey =>
  monthOf(addMonths(firstDay(month), months));

/** İşlem girilebilen aylar: en fazla bir yıl ileri */
export const isMonthKey = (value: string): boolean =>
  /^\d{4}-\d{2}$/.test(value) &&
  isDateKey(firstDay(value)) &&
  value >= monthOf(MIN_DATE) &&
  value <= monthOf(maxDate());

/** Adresteki ayı okur; yoksa ya da bozuksa bu ay */
export function parseMonth(param: string | string[] | undefined): MonthKey {
  const value = Array.isArray(param) ? param[0] : param;
  return value && isMonthKey(value) ? value : currentMonth();
}

/** Ayı adreste taşıyan sayfanın bağlantısı; bu ayın adresi yalındır */
export const monthHref = (path: string, month: MonthKey): string =>
  month === currentMonth() ? path : `${path}?ay=${month}`;

/**
 * Grafikte gösterilecek son ay. Seçilen ay bu ayla biten aralıktaysa aralık yerinde kalır ki aylar
 * arasında gezerken grafik kaymasın; değilse seçilen ay sona gelir.
 */
export const chartEndMonth = (selected: MonthKey, count: number): MonthKey => {
  const current = currentMonth();
  return selected <= current && selected > shiftMonth(current, -count) ? current : selected;
};
