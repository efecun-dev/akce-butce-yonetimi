/**
 * Hesap bakiyesi hesapları. Kayan nokta hatası olmasın diye tutarlar kuruş cinsinden tam sayıyla toplanır.
 * Decimal(14, 2) sınırındaki tutarlar bile kuruşta güvenli tam sayı aralığında kalır.
 */

/** Veritabanındaki Decimal(14, 2) alanına sığan en büyük tutar */
export const MAX_KURUS = 99_999_999_999_999;

/** Prisma Decimal, string ya da sayı */
export type MoneyLike = { toString(): string } | null | undefined;

export function toKurus(value: MoneyLike): number {
  if (value === null || value === undefined) return 0;
  const kurus = Math.round(Number(value.toString()) * 100);
  if (!Number.isSafeInteger(kurus)) throw new TypeError(`Geçersiz tutar: ${value}`);
  return kurus;
}

/** 1245075 → "12450.75" (veritabanına ve formatMoney'e uygun) */
export function fromKurus(kurus: number): string {
  const abs = Math.abs(kurus);
  const text = `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
  return kurus < 0 ? `-${text}` : text;
}

export type BalanceParts = {
  opening: MoneyLike;
  income?: MoneyLike;
  expense?: MoneyLike;
  /** Bu hesaptan başka hesaba giden */
  transferOut?: MoneyLike;
  /** Başka hesaptan bu hesaba gelen */
  transferIn?: MoneyLike;
};

/** Güncel bakiye (kuruş) = açılış + gelir − gider − giden transfer + gelen transfer */
export function accountBalance(parts: BalanceParts): number {
  return (
    toKurus(parts.opening) +
    toKurus(parts.income) -
    toKurus(parts.expense) -
    toKurus(parts.transferOut) +
    toKurus(parts.transferIn)
  );
}

/** Varlıklar (artı bakiyeler), borçlar (eksi bakiyeler, artı sayı olarak) ve net */
export function summarizeBalances(balances: number[]) {
  let assets = 0;
  let debts = 0;
  for (const balance of balances) {
    if (balance >= 0) assets += balance;
    else debts -= balance;
  }
  return { assets, debts, net: assets - debts };
}
