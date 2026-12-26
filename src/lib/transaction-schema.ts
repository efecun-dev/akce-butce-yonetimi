import { z } from "zod";
import { MAX_KURUS, toKurus } from "@/lib/account-balance";
import { addMonths, isDateKey, todayKey } from "@/lib/calendar";
import { categoryKinds } from "@/lib/category-schema";
import { parseMoney } from "@/lib/format";

export const entryTypes = ["EXPENSE", "INCOME", "TRANSFER"] as const;
export type EntryType = (typeof entryTypes)[number];

export const entryTypeInfo: Record<EntryType, { label: string }> = {
  EXPENSE: { label: "Gider" },
  INCOME: { label: "Gelir" },
  TRANSFER: { label: "Transfer" },
};

export const MIN_DATE = "2000-01-01";
/** Bir yıldan ileri tarih büyük olasılıkla yanlış yazılmış yıldır */
export const maxDate = () => addMonths(todayKey(), 12);

export const NOTE_MAX = 200;

/** Sıfırdan büyük tutar: kullanıcının yazdığı metin ("1.250,50") kuruşa çevrilir */
export const amountField = z.string().transform((text, ctx) => {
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
});

/** Her türde bulunan alanlar */
const commonFields = {
  amount: amountField,
  date: z
    .string()
    .refine(isDateKey, { error: "Bir tarih seç.", abort: true })
    .refine((date) => date >= MIN_DATE && date <= maxDate(), {
      error: "Tarih en fazla bir yıl ileride olabilir.",
    }),
  accountId: z.string().min(1, "Bir hesap seç."),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, `Açıklama en fazla ${NOTE_MAX} karakter olabilir.`)
    .transform((note) => note || null),
};

/** Gelir ve giderin kategorisi, transferin hedef hesabı vardır */
export const entrySchema = z.discriminatedUnion(
  "type",
  [
    z.object({
      type: z.enum(categoryKinds),
      ...commonFields,
      categoryId: z.string().min(1, "Bir kategori seç."),
    }),
    z
      .object({
        type: z.literal("TRANSFER"),
        ...commonFields,
        toAccountId: z.string().min(1, "Paranın gideceği hesabı seç."),
      })
      .refine((transfer) => transfer.toAccountId !== transfer.accountId, {
        path: ["toAccountId"],
        error: "Para aynı hesaba aktarılamaz, başka hesap seç.",
      }),
  ],
  { error: "Gider, gelir ya da transfer seç." },
);

export type EntryInput = z.output<typeof entrySchema>;

type KeyOfEach<T> = T extends unknown ? keyof T : never;
/** Formda hata gösterilebilen alanlar */
export type EntryField = KeyOfEach<EntryInput>;
