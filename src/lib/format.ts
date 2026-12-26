/**
 * Akçe biçimlendirme yardımcıları (tr-TR).
 * Tüm tutarlar Türk lirası, tüm tarihler Europe/Istanbul saat dilimindedir.
 */

export const LOCALE = "tr-TR";
export const TIME_ZONE = "Europe/Istanbul";
export const CURRENCY = "TRY";

/** Veritabanından gelen Decimal değerler string olarak da gelebilir. */
export type AmountInput = number | string | bigint;

function toNumber(value: AmountInput): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  const n = Number(value);
  if (Number.isNaN(n)) throw new TypeError(`Geçersiz tutar: ${value}`);
  return n;
}

export type MoneyOptions = {
  /**
   * Kuruş hanesi. "auto" tam sayılarda kuruşu gizler (₺100.000), küsuratlıda gösterir (₺12.450,75).
   * Varsayılan: "auto"
   */
  decimals?: "auto" | 0 | 2;
  /** Pozitif tutarlarda + işareti gösterir (gelir/gider farkları için). */
  showSign?: boolean;
  /** Büyük tutarları kısaltır: ₺2,8 Mn (araya bölünmez boşluk girer) */
  compact?: boolean;
};

const moneyFormatters = new Map<string, Intl.NumberFormat>();

function moneyFormatter(fractionDigits: 0 | 2, showSign: boolean, compact: boolean) {
  const key = `${fractionDigits}|${showSign}|${compact}`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: CURRENCY,
      minimumFractionDigits: compact ? 0 : fractionDigits,
      maximumFractionDigits: compact ? 1 : fractionDigits,
      signDisplay: showSign ? "exceptZero" : "auto",
      notation: compact ? "compact" : "standard",
    });
    moneyFormatters.set(key, formatter);
  }
  return formatter;
}

/** ₺12.450,75 biçiminde para tutarı. */
export function formatMoney(value: AmountInput, options: MoneyOptions = {}): string {
  const { decimals = "auto", showSign = false, compact = false } = options;
  const amount = toNumber(value);
  const fractionDigits = decimals === "auto" ? (Number.isInteger(amount) ? 0 : 2) : decimals;
  return moneyFormatter(fractionDigits, showSign, compact).format(amount);
}

/**
 * Kullanıcının yazdığı tutarı sayıya çevirir. Kabul edilenler:
 * "12.450,75", "12450,75", "₺ 12.450", "1.000", "-250,5", "12450.75" (tek nokta ve 1-2 hane: ondalık sayılır)
 * Geçersizse null döner.
 */
export function parseMoney(input: string): number | null {
  let s = input
    .trim()
    .replace(/[₺\s]/g, "")
    .replace(/^TL|TL$/gi, "");
  if (!s) return null;

  const negative = s.startsWith("-");
  if (negative || s.startsWith("+")) s = s.slice(1);

  if (s.includes(",")) {
    // Türkçe biçim: nokta binlik, virgül ondalık
    if (s.indexOf(",") !== s.lastIndexOf(",")) return null;
    const [whole, fraction] = s.split(",");
    if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(whole) || !/^\d{1,2}$/.test(fraction)) return null;
    s = `${whole.replace(/\./g, "")}.${fraction}`;
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // 1.000 veya 12.450.000: yalnızca binlik ayırıcı
    s = s.replace(/\./g, "");
  } else if (!/^\d+(\.\d{1,2})?$/.test(s)) {
    return null;
  }

  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

/** Tutar kutusunda anlaşılan tutarı Türkçe yazar: "1250.5" → "1.250,50"; anlaşılmayanı olduğu gibi bırakır */
export function formatAmountText(text: string): string {
  const value = parseMoney(text);
  if (value === null) return text;
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** %22,0 biçiminde yüzde. value oran olarak verilir: 0.22 → %22,0 */
export function formatPercent(ratio: number, fractionDigits = 1): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(ratio);
}

/** Paydanın paya oranını yüzde olarak verir; payda 0 ise %0,0. */
export function formatShare(part: AmountInput, total: AmountInput, fractionDigits = 1): string {
  const t = toNumber(total);
  return formatPercent(t === 0 ? 0 : toNumber(part) / t, fractionDigits);
}

export type DateInput = Date | string | number;

function toDate(value: DateInput): Date {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new TypeError(`Geçersiz tarih: ${String(value)}`);
  return d;
}

const dateStyles = {
  /** 05.12.2026 */
  numeric: { day: "2-digit", month: "2-digit", year: "numeric" },
  /** 5 Ara 2026 */
  short: { day: "numeric", month: "short", year: "numeric" },
  /** 5 Aralık 2026 */
  long: { day: "numeric", month: "long", year: "numeric" },
  /** 5 Aralık 2026 Cumartesi */
  full: { day: "numeric", month: "long", year: "numeric", weekday: "long" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof dateStyles;

/** Tarihi Türkçe biçimde verir. Varsayılan: "5 Ara 2026" */
export function formatDate(value: DateInput, style: DateStyle = "short"): string {
  return new Intl.DateTimeFormat(LOCALE, { ...dateStyles[style], timeZone: TIME_ZONE }).format(
    toDate(value),
  );
}

/** "Aralık 2026" */
export function formatMonth(value: DateInput): string {
  return new Intl.DateTimeFormat(LOCALE, {
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(toDate(value));
}

/** "Aralık" ya da "Ara" */
export function formatMonthName(value: DateInput, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat(LOCALE, { month: style, timeZone: TIME_ZONE }).format(
    toDate(value),
  );
}

/** "14:05" */
export function formatTime(value: DateInput): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(toDate(value));
}

/** "Bugün", "Dün" ya da tarih. İşlem listelerinde gün başlıkları için. */
export function formatDayLabel(value: DateInput, now: DateInput = new Date()): string {
  const key = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d); // YYYY-MM-DD
  const target = key(toDate(value));
  const today = toDate(now);
  if (target === key(today)) return "Bugün";
  if (target === key(new Date(today.getTime() - 86_400_000))) return "Dün";
  return formatDate(value, "long");
}
