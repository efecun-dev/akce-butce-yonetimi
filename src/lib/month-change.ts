import { formatMoney, formatPercent } from "@/lib/format";
import { fromKurus } from "@/lib/account-balance";

type ChangeInput = {
  /** Kuruş */
  current: number;
  previous: number;
  /** "Kasım" */
  previousName: string;
  /** Ay bitti mi: süren ayı bitmiş ayla yüzde olarak karşılaştırmak yanıltır */
  isComplete: boolean;
};

/** Tutarın altına yazılan karşılaştırma: "Kasım ayına göre %8,2 arttı" ya da "Kasım ayında ₺99.500" */
export function describeChange({ current, previous, previousName, isComplete }: ChangeInput) {
  if (!isComplete || previous === 0 || current === 0) {
    return `${previousName} ayında ${formatMoney(fromKurus(previous))}`;
  }
  if (current === previous) return `${previousName} ayıyla aynı`;
  const ratio = Math.abs(current - previous) / previous;
  // %0,0 arttı yazmasın
  const percent = ratio < 0.001 ? `%0,1’den az` : formatPercent(ratio);
  return `${previousName} ayına göre ${percent} ${current > previous ? "arttı" : "azaldı"}`;
}
