import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { formatMonth } from "@/lib/format";
import { currentMonth, firstDay, isMonthKey, shiftMonth, type MonthKey } from "@/lib/month";
import { buttonClass } from "./button";

type MonthNavProps = { month: MonthKey; hrefFor: (month: MonthKey) => string };

/** Aylar arasında geçiş: ‹ Aralık 2026 › ve başka aydayken "Bu ay" */
export function MonthNav({ month, hrefFor }: MonthNavProps) {
  const step = (months: number) => {
    const target = shiftMonth(month, months);
    const Icon = months < 0 ? ChevronLeftIcon : ChevronRightIcon;
    const className = buttonClass({ variant: "secondary" }, "w-control px-0");
    const icon = <Icon width={16} height={16} />;
    if (!isMonthKey(target)) {
      return (
        <span aria-hidden="true" className={`${className} pointer-events-none opacity-40`}>
          {icon}
        </span>
      );
    }
    return (
      <Link
        href={hrefFor(target)}
        scroll={false}
        aria-label={`${months < 0 ? "Önceki ay" : "Sonraki ay"}: ${formatMonth(firstDay(target))}`}
        className={className}
      >
        {icon}
      </Link>
    );
  };
  const today = currentMonth();
  return (
    <nav aria-label="Ay" className="flex items-center gap-2">
      {step(-1)}
      <span
        aria-live="polite"
        className="font-display min-w-32 text-center text-base font-semibold"
      >
        {formatMonth(firstDay(month))}
      </span>
      {step(1)}
      {month !== today && (
        <Link href={hrefFor(today)} scroll={false} className={buttonClass({ variant: "ghost" })}>
          Bu ay
        </Link>
      )}
    </nav>
  );
}
