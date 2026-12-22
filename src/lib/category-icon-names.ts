/**
 * Kategorilerde kullanılabilen ikonlar: veritabanındaki icon alanında saklanan ad ve ekranda okunan etiketi.
 * Karşılık gelen çizimler components/categories/category-icon.tsx içindedir.
 */
export const categoryIconLabels = {
  maas: "Maaş",
  is: "İş çantası",
  bilgisayar: "Bilgisayar",
  anahtar: "Anahtar",
  yatirim: "Yükselen grafik",
  para: "Bozuk para",
  ev: "Ev",
  yatak: "Yatak",
  alet: "Alet",
  market: "Market arabası",
  fatura: "Fatura",
  elektrik: "Elektrik",
  su: "Su",
  dogalgaz: "Alev",
  internet: "Kablosuz ağ",
  telefon: "Telefon",
  araba: "Araba",
  yakit: "Yakıt pompası",
  otobus: "Otobüs",
  yemek: "Çatal bıçak",
  kahve: "Kahve",
  egitim: "Mezuniyet kepi",
  kitap: "Kitap",
  saglik: "Sağlık",
  spor: "Spor",
  giyim: "Giyim",
  bakim: "Makas",
  eglence: "Sinema",
  muzik: "Müzik",
  cocuk: "Çocuk",
  evcil: "Evcil hayvan",
  hediye: "Hediye",
  doga: "Ağaçlar",
  banka: "Banka",
  kart: "Kart",
  magaza: "Mağaza",
  paket: "Paket",
  anlasma: "El sıkışma",
  abonelik: "Yinelenen",
  ekip: "Ekip",
  kargo: "Kamyon",
  reklam: "Megafon",
  bulut: "Bulut",
  "hesap-makinesi": "Hesap makinesi",
  ucak: "Uçak",
  bina: "Bina",
  yazici: "Yazıcı",
  yuzde: "Yüzde",
  sigorta: "Kalkan",
  etiket: "Etiket",
  diger: "Üç nokta",
} as const;

export type CategoryIconName = keyof typeof categoryIconLabels;

export const categoryIconNames = Object.keys(categoryIconLabels) as CategoryIconName[];

export function isCategoryIconName(value: string | null | undefined): value is CategoryIconName {
  return categoryIconNames.includes(value as CategoryIconName);
}
