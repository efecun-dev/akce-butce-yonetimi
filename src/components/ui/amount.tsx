import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { formatMoney, type AmountInput, type MoneyOptions } from "@/lib/format";

type AmountTone = "auto" | "income" | "expense" | "neutral";

const toneClass: Record<Exclude<AmountTone, "auto">, string> = {
  income: "text-income",
  expense: "text-expense",
  neutral: "",
};

export type AmountProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  MoneyOptions & {
    value: AmountInput;
    /** "auto": pozitif gelir rengi, negatif gider rengi */
    tone?: AmountTone;
  };

/** Para tutarını tr-TR biçiminde ve sabit genişlikli rakamlarla gösterir. */
export function Amount({
  value,
  tone = "neutral",
  decimals,
  showSign,
  compact,
  className,
  ...props
}: AmountProps) {
  const resolved =
    tone === "auto"
      ? Number(value) < 0
        ? "expense"
        : Number(value) > 0
          ? "income"
          : "neutral"
      : tone;
  return (
    <span className={cn("tabular-nums", toneClass[resolved], className)} {...props}>
      {formatMoney(value, { decimals, showSign, compact })}
    </span>
  );
}
