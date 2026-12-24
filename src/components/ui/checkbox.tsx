"use client";

import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

type CheckboxProps = {
  label: string;
  /** Etiket yalnızca ekran okuyucuya okunur; satır başındaki kutular için */
  hideLabel?: boolean;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  name?: string;
  className?: string;
};

/** Etiketli onay kutusu */
export function Checkbox({
  label,
  hideLabel,
  checked,
  onCheckedChange,
  name,
  className,
}: CheckboxProps) {
  return (
    <label
      className={cn("min-h-control-sm flex cursor-pointer items-center gap-2 text-sm", className)}
    >
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition",
          "peer-focus-visible:outline-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
          checked ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface",
        )}
      >
        {checked && <CheckIcon width={12} height={12} strokeWidth={3} />}
      </span>
      {hideLabel ? <span className="sr-only">{label}</span> : label}
    </label>
  );
}
