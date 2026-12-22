/**
 * Kategorilerde kullanılabilen ikonların adları. Veritabanındaki icon alanında bu adlar saklanır;
 * karşılık gelen çizimler components/categories/category-icon.tsx içindedir.
 */
export const categoryIconNames = [
  "maas",
  "is",
  "bilgisayar",
  "anahtar",
  "yatirim",
  "para",
  "ev",
  "yatak",
  "alet",
  "market",
  "fatura",
  "elektrik",
  "su",
  "dogalgaz",
  "internet",
  "telefon",
  "araba",
  "yakit",
  "otobus",
  "yemek",
  "kahve",
  "egitim",
  "kitap",
  "saglik",
  "spor",
  "giyim",
  "bakim",
  "eglence",
  "muzik",
  "cocuk",
  "evcil",
  "hediye",
  "doga",
  "banka",
  "kart",
  "magaza",
  "paket",
  "anlasma",
  "abonelik",
  "ekip",
  "kargo",
  "reklam",
  "bulut",
  "hesap-makinesi",
  "ucak",
  "bina",
  "yazici",
  "yuzde",
  "sigorta",
  "etiket",
  "diger",
] as const;

export type CategoryIconName = (typeof categoryIconNames)[number];

export function isCategoryIconName(value: string | null | undefined): value is CategoryIconName {
  return categoryIconNames.includes(value as CategoryIconName);
}
