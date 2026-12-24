import { z } from "zod";
import { addDays, addMonths, isDateKey, todayKey, type DateKey } from "@/lib/calendar";

export const frequencies = ["WEEKLY", "MONTHLY", "YEARLY"] as const;
export type Frequency = (typeof frequencies)[number];

export const frequencyInfo: Record<Frequency, { label: string }> = {
  WEEKLY: { label: "Her hafta" },
  MONTHLY: { label: "Her ay" },
  YEARLY: { label: "Her yıl" },
};

/** Geçmişten başlayan tekrar en fazla bu günden başlar; aradaki işlemlerin hepsi eklenir */
export const minRepeatStart = () => addMonths(todayKey(), -12);

/** İşlem formunun tekrar alanları; ilk gün, işlemin tarihidir */
export const recurrenceSchema = z.object({
  frequency: z.enum(frequencies, { error: "Ne sıklıkla tekrarlanacağını seç." }),
  /** Boş metin süresiz demektir */
  endDate: z
    .string()
    .refine((value) => value === "" || isDateKey(value), { error: "Bir bitiş tarihi seç." })
    .transform((value) => value || null),
});
export type RecurrenceInput = z.output<typeof recurrenceSchema>;

type Schedule = {
  frequency: Frequency;
  startDate: DateKey;
  nextDate: DateKey;
  endDate: DateKey | null;
};

/** Başlangıçtan sonraki n. tekrar. Hep başlangıçtan sayılır ki 31 Ocak, 28 Şubat, 31 Mart diye gitsin. */
function occurrence({ frequency, startDate }: Schedule, n: number): DateKey {
  if (frequency === "WEEKLY") return addDays(startDate, 7 * n);
  return addMonths(startDate, frequency === "MONTHLY" ? n : 12 * n);
}

/** Bugüne kadar (bugün dahil) eklenmesi gereken günler ve bugünden sonraki ilk tekrar */
export function advance(schedule: Schedule, today: DateKey): { due: DateKey[]; nextDate: DateKey } {
  const { nextDate, endDate } = schedule;
  const due: DateKey[] = [];
  for (let n = 0; ; n++) {
    const day = occurrence(schedule, n);
    if (day < nextDate) continue;
    if (day > today) return { due, nextDate: day };
    if (!endDate || day <= endDate) due.push(day);
  }
}
