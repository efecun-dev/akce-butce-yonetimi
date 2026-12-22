import type { CategoryIconName } from "@/lib/category-icon-names";

export type DefaultCategory = {
  name: string;
  icon: CategoryIconName;
  /** #RRGGBB; alt kategoriler üst kategorinin rengini alır */
  color: string;
  children?: { name: string; icon: CategoryIconName }[];
};

export type DefaultCategorySet = { income: DefaultCategory[]; expense: DefaultCategory[] };

/** Gelirler yeşil tonlarında, giderler akış ekranındaki renkli palette */
const green = ["#8BEFB5", "#3DDC97", "#1FC488", "#12A472", "#0E8F63"] as const;

const family: DefaultCategorySet = {
  income: [
    { name: "Maaş", icon: "maas", color: green[0] },
    { name: "Ek iş", icon: "bilgisayar", color: green[1] },
    { name: "Kira geliri", icon: "anahtar", color: green[2] },
    { name: "Faiz ve yatırım", icon: "yatirim", color: green[3] },
    { name: "Diğer gelir", icon: "para", color: green[4] },
  ],
  expense: [
    {
      name: "Konut",
      icon: "ev",
      color: "#F2A06B",
      children: [
        { name: "Kira", icon: "anahtar" },
        { name: "Aidat", icon: "bina" },
        { name: "Tamir ve ev eşyası", icon: "alet" },
      ],
    },
    { name: "Market", icon: "market", color: "#F5C451" },
    {
      name: "Faturalar",
      icon: "fatura",
      color: "#6CA6F5",
      children: [
        { name: "Elektrik", icon: "elektrik" },
        { name: "Su", icon: "su" },
        { name: "Doğalgaz", icon: "dogalgaz" },
        { name: "İnternet ve telefon", icon: "internet" },
      ],
    },
    {
      name: "Ulaşım",
      icon: "araba",
      color: "#5CC8D6",
      children: [
        { name: "Akaryakıt", icon: "yakit" },
        { name: "Toplu taşıma", icon: "otobus" },
        { name: "Araç bakımı ve sigorta", icon: "alet" },
      ],
    },
    { name: "Dışarıda yemek", icon: "yemek", color: "#E58BC8" },
    { name: "Eğitim", icon: "egitim", color: "#A78BFA" },
    { name: "Sağlık", icon: "saglik", color: "#F47C7C" },
    { name: "Çocuk", icon: "cocuk", color: "#F5C451" },
    { name: "Giyim", icon: "giyim", color: "#6CA6F5" },
    { name: "Kişisel bakım", icon: "bakim", color: "#E58BC8" },
    { name: "Eğlence ve abonelik", icon: "eglence", color: "#A78BFA" },
    { name: "Kredi taksitleri", icon: "banka", color: "#F47C7C" },
    { name: "Hediye ve bağış", icon: "hediye", color: "#5CC8D6" },
    { name: "Diğer gider", icon: "diger", color: "#7D838B" },
  ],
};

const company: DefaultCategorySet = {
  income: [
    { name: "Ürün satışları", icon: "magaza", color: green[0] },
    { name: "Hizmet gelirleri", icon: "anlasma", color: green[1] },
    { name: "Abonelik gelirleri", icon: "abonelik", color: green[2] },
    { name: "Faiz ve kur farkı", icon: "yatirim", color: green[3] },
    { name: "Diğer gelir", icon: "para", color: green[4] },
  ],
  expense: [
    {
      name: "Personel",
      icon: "ekip",
      color: "#6CA6F5",
      children: [
        { name: "Maaşlar", icon: "maas" },
        { name: "Yemek ve yol", icon: "yemek" },
      ],
    },
    { name: "Tedarik", icon: "paket", color: "#F2A06B" },
    {
      name: "Vergi ve SGK",
      icon: "yuzde",
      color: "#F47C7C",
      children: [
        { name: "KDV", icon: "fatura" },
        { name: "SGK primleri", icon: "sigorta" },
        { name: "Diğer vergiler", icon: "yuzde" },
      ],
    },
    {
      name: "Kira ve ofis",
      icon: "bina",
      color: "#F5C451",
      children: [
        { name: "Ofis kirası", icon: "anahtar" },
        { name: "Ofis faturaları", icon: "fatura" },
        { name: "Ofis malzemeleri", icon: "yazici" },
      ],
    },
    { name: "Pazarlama", icon: "reklam", color: "#E58BC8" },
    { name: "Yazılım", icon: "bulut", color: "#A78BFA" },
    { name: "Lojistik", icon: "kargo", color: "#5CC8D6" },
    { name: "Muhasebe ve danışmanlık", icon: "hesap-makinesi", color: "#6CA6F5" },
    { name: "Seyahat ve temsil", icon: "ucak", color: "#F5C451" },
    { name: "Banka ve kredi giderleri", icon: "banka", color: "#F47C7C" },
    { name: "Diğer gider", icon: "diger", color: "#7D838B" },
  ],
};

/** Yeni açılan alana eklenen başlangıç kategorileri */
export const defaultCategories = { FAMILY: family, COMPANY: company } as const;
