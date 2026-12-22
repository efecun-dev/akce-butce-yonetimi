import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "neutral" | "income" | "expense" | "warn" | "error";

const tones: Record<BadgeTone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  income: "border-income/30 bg-income/10 text-income",
  expense: "border-expense/30 bg-expense/10 text-expense",
  warn: "border-warn/30 bg-warn/10 text-warn",
  error: "border-error/30 bg-error/10 text-error",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone };

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
