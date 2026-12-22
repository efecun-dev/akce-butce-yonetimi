import { z } from "zod";
import { parseMoney } from "@/lib/format";
import { fromKurus, toKurus } from "@/lib/account-balance";

export const accountTypes = ["BANK", "CASH", "CREDIT_CARD", "SAVINGS", "OTHER"] as const;
export type AccountTypeValue = (typeof accountTypes)[number];

export const accountTypeInfo: Record<
  AccountTypeValue,
  { label: string; description: string; suggestedName: string; color: string }
> = {
  BANK: {
    label: "Banka hesabı",
    description: "Vadesiz ya da maaş hesabı",
    suggestedName: "Vadesiz hesap",
    color: "#6CA6F5",
  },
  CASH: {
    label: "Nakit",
    description: "Cüzdan, kasa",
    suggestedName: "Nakit",
    color: "#F5C451",
  },
  CREDIT_CARD: {
    label: "Kredi kartı",
    description: "Borç olarak izlenir",
    suggestedName: "Kredi kartı",
    color: "#F47C7C",
  },
  SAVINGS: {
    label: "Birikim",
    description: "Vadeli hesap, altın, yatırım",
    suggestedName: "Birikim hesabı",
    color: "#3DDC97",
  },
  OTHER: {
    label: "Diğer",
    description: "Diğer türlere uymayanlar",
    suggestedName: "Hesap",
    color: "#7D838B",
  },
};

/** Hesap ve kategori renkleri (globals.css'teki grafik paletiyle aynı) */
export const colorPalette = [
  { value: "#6CA6F5", label: "Mavi" },
  { value: "#5CC8D6", label: "Turkuaz" },
  { value: "#3DDC97", label: "Yeşil" },
  { value: "#F5C451", label: "Sarı" },
  { value: "#F2A06B", label: "Turuncu" },
  { value: "#F47C7C", label: "Kırmızı" },
  { value: "#E58BC8", label: "Pembe" },
  { value: "#A78BFA", label: "Mor" },
  { value: "#7D838B", label: "Gri" },
] as const;

/** Decimal(14, 2) sınırı */
const MAX_KURUS = 99_999_999_999_999;

export const accountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ad en az 2 karakter olmalı.")
    .max(40, "Ad en fazla 40 karakter olabilir."),
  type: z.enum(accountTypes, { error: "Bir tür seç." }),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Bir renk seç."),
  /** Kullanıcının yazdığı metin ("12.450,75") kuruşa çevrilir; boşsa 0 */
  amount: z.string().transform((text, ctx) => {
    const value = text.trim() === "" ? 0 : parseMoney(text);
    if (value === null) {
      ctx.addIssue({ code: "custom", message: "Tutarı 12.450,75 gibi yaz." });
      return z.NEVER;
    }
    if (Math.abs(value) > MAX_KURUS / 100) {
      ctx.addIssue({ code: "custom", message: "Tutar çok büyük." });
      return z.NEVER;
    }
    return toKurus(value);
  }),
});

/** Doğrulanmış formdan veritabanı alanları. Kartta yazılan borç eksi bakiye olarak saklanır. */
export function toAccountData({ amount, ...account }: z.output<typeof accountSchema>) {
  return {
    ...account,
    openingBalance: fromKurus(account.type === "CREDIT_CARD" ? 0 - amount : amount),
  };
}
