"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

type ColorPickerProps = {
  name: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  error?: string;
};

/** Hazır renklerden seçim. Paletin dışındaki kayıtlı renk de listede durur. */
export function ColorPicker({
  name,
  label,
  value,
  onValueChange,
  options,
  error,
}: ColorPickerProps) {
  const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
  // Kayıtlı renk palette yoksa listeye eklenir; başka renk seçilince de geri dönülebilsin diye kalır
  const [saved] = useState(value);
  const all = options.some((o) => same(o.value, saved))
    ? options
    : [...options, { value: saved, label: "Şimdiki renk" }];

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map((option) => {
          const checked = same(option.value, value);
          return (
            <label
              key={option.value}
              title={option.label}
              className={cn(
                "size-control-sm flex cursor-pointer items-center justify-center rounded-full transition",
                "has-[:focus-visible]:outline-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
                !checked && "hover:brightness-110",
              )}
              style={{ backgroundColor: option.value }}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onValueChange(option.value)}
                aria-label={option.label}
                className="sr-only"
              />
              {checked && (
                <CheckIcon width={16} height={16} strokeWidth={2.6} className="text-brand-950" />
              )}
            </label>
          );
        })}
      </div>
      {error && <p className="text-error mt-1.5 text-xs">{error}</p>}
    </fieldset>
  );
}
