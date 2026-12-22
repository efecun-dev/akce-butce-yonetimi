import { z } from "zod";
import { categoryIconNames } from "@/lib/category-icon-names";
import { colorPalette, incomePalette } from "@/lib/palette";

export const categoryKinds = ["EXPENSE", "INCOME"] as const;
export type CategoryKindValue = (typeof categoryKinds)[number];

export const categoryKindInfo = {
  EXPENSE: { label: "Gider", plural: "Giderler", palette: colorPalette },
  INCOME: { label: "Gelir", plural: "Gelirler", palette: incomePalette },
} as const satisfies Record<CategoryKindValue, object>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ad en az 2 karakter olmalı.")
    .max(40, "Ad en fazla 40 karakter olabilir."),
  kind: z.enum(categoryKinds, { error: "Gelir ya da gider seç." }),
  /** Boş metin ana kategori demektir */
  parentId: z.string().transform((id) => id || null),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Bir renk seç."),
  icon: z.enum(categoryIconNames, { error: "Bir ikon seç." }),
});

/** Türkçe büyük/küçük harf farkını (İ/i, I/ı) gözeterek adları karşılaştırır */
export function isSameName(a: string, b: string) {
  const plain = (s: string) => s.trim().toLocaleLowerCase("tr-TR");
  return plain(a) === plain(b);
}
