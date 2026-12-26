/** Limitin durumu: uyarı eşiğinin altında, eşiğe ulaşmış ya da aşılmış */
export type BudgetStatus = "ok" | "near" | "over";

/** Uyarı eşiği seçenekleri (yüzde). 100: yalnızca limit aşılınca uyarılır. */
export const alertThresholds = [50, 60, 70, 80, 90, 100] as const;
export const DEFAULT_THRESHOLD = 80;

/** Tutarlar kuruş */
export function budgetStatus(spent: number, limit: number, threshold: number): BudgetStatus {
  if (spent > limit) return "over";
  return threshold < 100 && spent * 100 >= limit * threshold ? "near" : "ok";
}
