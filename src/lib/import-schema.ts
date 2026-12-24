import { z } from "zod";
import { MAX_KURUS } from "@/lib/account-balance";
import { isDateKey } from "@/lib/calendar";
import { maxDate, MIN_DATE, NOTE_MAX } from "@/lib/transaction-schema";

/** Bir seferde içe aktarılabilen işlem sayısı */
export const IMPORT_MAX = 1000;

/** Satırın yazılacağı yer: kategori ya da transferin öbür hesabı. Seçim kutusunda da bu metin kullanılır. */
export type ImportTarget = `category:${string}` | `account:${string}`;

export const importRowSchema = z.object({
  date: z
    .string()
    .refine(isDateKey, { abort: true })
    .refine((date) => date >= MIN_DATE && date <= maxDate()),
  /** Kuruş; hesaptan çıkan para eksi, giren artı */
  amount: z
    .int()
    .min(-MAX_KURUS)
    .max(MAX_KURUS)
    .refine((amount) => amount !== 0),
  note: z.string().trim().min(1).max(NOTE_MAX).nullable(),
});

export const importRowsSchema = z.array(importRowSchema).min(1).max(IMPORT_MAX);

export const importEntriesSchema = z
  .array(
    importRowSchema.extend({
      target: z.templateLiteral([z.enum(["category", "account"]), ":", z.string().min(1)]),
    }),
  )
  .min(1)
  .max(IMPORT_MAX);

export type ImportRow = z.output<typeof importRowSchema>;
export type ImportEntry = ImportRow & { target: ImportTarget };
