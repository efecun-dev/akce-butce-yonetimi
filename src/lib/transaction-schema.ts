import { z } from "zod";
import { MAX_KURUS, toKurus } from "@/lib/account-balance";
import { addMonths, isDateKey, todayKey } from "@/lib/calendar";
import { parseMoney } from "@/lib/format";

/** Formdan girilen türler; hesaplar arası transferin ayrı formu var */
export const entryTypes = ["EXPENSE", "INCOME"] as const;
export type EntryType = (typeof entryTypes)[number];

export const entryTypeInfo: Record<EntryType, { label: string }> = {
  EXPENSE: { label: "Gider" },
  INCOME: { label: "Gelir" },
};

export const MIN_DATE = "2000-01-01";
/** Bir yıldan ileri tarih büyük olasılıkla yanlış yazılmış yıldır */
export const maxDate = () => addMonths(todayKey(), 12);

export const NOTE_MAX = 200;

export const entrySchema = z.object({
  type: z.enum(entryTypes, { error: "Gelir ya da gider seç." }),
  /** Kullanıcının yazdığı metin ("1.250,50") kuruşa çevrilir */
  amount: z.string().transform((text, ctx) => {
    const fail = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (text.trim() === "") return fail("Tutarı yaz.");
    const value = parseMoney(text);
    if (value === null) return fail("Tutarı 1.250,50 gibi yaz.");
    if (value <= 0) return fail("Tutar sıfırdan büyük olmalı.");
    if (value > MAX_KURUS / 100) return fail("Tutar çok büyük.");
    return toKurus(value);
  }),
  date: z
    .string()
    .refine(isDateKey, { error: "Bir tarih seç.", abort: true })
    .refine((date) => date >= MIN_DATE && date <= maxDate(), {
      error: "Tarih en fazla bir yıl ileride olabilir.",
    }),
  accountId: z.string().min(1, "Bir hesap seç."),
  categoryId: z.string().min(1, "Bir kategori seç."),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, `Açıklama en fazla ${NOTE_MAX} karakter olabilir.`)
    .transform((note) => note || null),
});

export type EntryInput = z.output<typeof entrySchema>;
