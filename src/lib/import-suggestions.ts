import type { CategoryIconName } from "@/lib/category-icon-names";
import { foldText } from "@/lib/fold-text";

/**
 * Banka açıklamasının değişmeyen kısmı: fiş numarası, tarih ve saat gibi rakam içeren sözcükler
 * atılır. "MİGROS 0412 ATAŞEHİR" ile "Migros 0533 Ataşehir" aynı sayılır.
 */
export function noteKey(note: string | null): string {
  return foldText(note ?? "")
    .split(/\s+/)
    .filter((word) => !/\d{2}/.test(word))
    .join(" ")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
}

/** Bilinen iş yeri ve ödeme adları. Kategori adı değiştirilmiş olabileceği için ikonuyla bulunur. */
const rules: { kind: "EXPENSE" | "INCOME"; icon: CategoryIconName; pattern: RegExp }[] = [
  {
    kind: "EXPENSE",
    icon: "yemek",
    pattern: /yemeksepeti|getir ?yemek|restoran|restaurant|lokanta|kebap|pide|cafe|kafe|starbucks/,
  },
  {
    kind: "EXPENSE",
    icon: "market",
    pattern: /migros|\bbim\b|\ba101\b|carrefour|macrocenter|\bsok\b|market|bakkal|\bgetir\b/,
  },
  { kind: "EXPENSE", icon: "yakit", pattern: /\bopet\b|\bshell\b|petrol|akaryakit/ },
  { kind: "EXPENSE", icon: "elektrik", pattern: /elektrik|enerjisa/ },
  { kind: "EXPENSE", icon: "dogalgaz", pattern: /dogal ?gaz|igdas|baskentgaz/ },
  { kind: "EXPENSE", icon: "su", pattern: /\b(iski|aski|izsu|buski)\b|su faturasi/ },
  {
    kind: "EXPENSE",
    icon: "internet",
    pattern: /turkcell|vodafone|turk telekom|superonline|turknet|internet fatura/,
  },
  { kind: "EXPENSE", icon: "otobus", pattern: /istanbulkart|ankarakart|izmirim kart|\biett\b/ },
  { kind: "EXPENSE", icon: "saglik", pattern: /eczane|hastane|medikal|\bdis klinig/ },
  { kind: "EXPENSE", icon: "giyim", pattern: /waikiki|koton|defacto|\bzara\b|\bmavi\b|boyner/ },
  { kind: "EXPENSE", icon: "eglence", pattern: /netflix|spotify|youtube|sinema|disney/ },
  { kind: "EXPENSE", icon: "anahtar", pattern: /\bkira(si)?\b/ },
  { kind: "EXPENSE", icon: "bina", pattern: /\baidat/ },
  { kind: "INCOME", icon: "maas", pattern: /\bmaas/ },
  { kind: "INCOME", icon: "anahtar", pattern: /\bkira(si)?\b/ },
  { kind: "INCOME", icon: "yatirim", pattern: /\bfaiz/ },
];

/** Açıklamadan kategori ikonu tahmin eder; bilmiyorsa null */
export function guessIcon(kind: "EXPENSE" | "INCOME", note: string | null) {
  const text = foldText(note ?? "").replace(/[^\p{L}\d]+/gu, " ");
  return rules.find((rule) => rule.kind === kind && rule.pattern.test(text))?.icon ?? null;
}
