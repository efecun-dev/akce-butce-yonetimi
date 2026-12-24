/**
 * Saatsiz takvim günleri ("2026-12-24"). İşlem tarihleri veritabanında da saatsiz (DATE) tutulur;
 * hesaplar UTC'de yapılır ki tarayıcının saat dilimi günü kaydırmasın.
 */
import { TIME_ZONE } from "@/lib/format";

export type DateKey = string;

const toDate = (key: DateKey) => new Date(`${key}T00:00:00Z`);
const toKey = (date: Date): DateKey => date.toISOString().slice(0, 10);

/** Türkiye'de şu anki gün */
export function todayKey(now: Date = new Date()): DateKey {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

/** Biçimi doğru ve takvimde gerçekten var olan gün mü (30 Şubat değil) */
export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && toKey(date) === value;
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = toDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toKey(date);
}

/** Ay ekler; hedef ay daha kısaysa son gününe iner (31 Ocak + 1 ay = 28 Şubat) */
export function addMonths(key: DateKey, months: number): DateKey {
  const [year, month, day] = key.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return toKey(new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))));
}

/** Haftanın günü: Pazartesi 0, Pazar 6 */
export function weekdayIndex(key: DateKey): number {
  return (toDate(key).getUTCDay() + 6) % 7;
}

/** Günün bulunduğu ayın takvimi: Pazartesi başlayan 6 hafta, komşu ayların günleriyle birlikte */
export function monthGrid(key: DateKey): DateKey[][] {
  const first = `${key.slice(0, 7)}-01`;
  const start = addDays(first, -weekdayIndex(first));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );
}
