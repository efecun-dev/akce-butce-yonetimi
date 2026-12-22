"use client";

import { cn } from "@/lib/cn";

type SegmentedProps<T extends string> = {
  name: string;
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  error?: string;
};

/** Yan yana iki üç seçenekten biri: form içinde radyo düğmeleri gibi çalışır */
export function Segmented<T extends string>({
  name,
  label,
  value,
  onValueChange,
  options,
  error,
}: SegmentedProps<T>) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="border-line bg-surface flex rounded-md border p-0.5">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "h-control-sm flex flex-1 cursor-pointer items-center justify-center rounded-sm px-2.5 text-sm font-medium transition",
                "has-[:focus-visible]:outline-primary has-[:focus-visible]:outline-2",
                checked ? "bg-surface-2 text-text" : "text-muted hover:text-text",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onValueChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
      {error && <p className="text-error mt-1.5 text-xs">{error}</p>}
    </fieldset>
  );
}
