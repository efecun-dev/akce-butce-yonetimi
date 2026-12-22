"use client";

import { iconTint } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  categoryIconLabels,
  categoryIconNames,
  type CategoryIconName,
} from "@/lib/category-icon-names";
import { categoryIcons } from "./category-icon";

type IconPickerProps = {
  name: string;
  label: string;
  value: CategoryIconName;
  onValueChange: (value: CategoryIconName) => void;
  /** Seçili ikon kategorinin rengiyle gösterilir */
  color: string;
  error?: string;
};

export function IconPicker({ name, label, value, onValueChange, color, error }: IconPickerProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-control-sm),1fr))] gap-1">
        {categoryIconNames.map((iconName) => {
          const Icon = categoryIcons[iconName];
          const checked = iconName === value;
          return (
            <label
              key={iconName}
              title={categoryIconLabels[iconName]}
              className={cn(
                "h-control-sm flex cursor-pointer items-center justify-center rounded-md transition",
                "has-[:focus-visible]:outline-primary has-[:focus-visible]:outline-2",
                !checked && "text-muted hover:bg-surface-2 hover:text-text",
              )}
              style={checked ? iconTint(color, 24) : undefined}
            >
              <input
                type="radio"
                name={name}
                value={iconName}
                checked={checked}
                onChange={() => onValueChange(iconName)}
                aria-label={categoryIconLabels[iconName]}
                className="sr-only"
              />
              <Icon aria-hidden="true" width={17} height={17} strokeWidth={1.8} />
            </label>
          );
        })}
      </div>
      {error && <p className="text-error mt-1.5 text-xs">{error}</p>}
    </fieldset>
  );
}
