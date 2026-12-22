"use client";

import type { ComponentType, SVGProps } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { ThemePreference } from "@/lib/theme";
import { setThemePreference, useThemePreference } from "./use-theme";

const options: {
  value: ThemePreference;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  { value: "dark", label: "Koyu", icon: MoonIcon },
  { value: "light", label: "Açık", icon: SunIcon },
  { value: "system", label: "Sistem", icon: MonitorIcon },
];

/** Tek tuşla Koyu → Açık → Sistem arasında geçiş yapar. Menülerde kullanılır. */
export function ThemeToggleButton({ className }: { className?: string }) {
  const preference = useThemePreference();
  const index = options.findIndex((o) => o.value === preference);
  const current = options[index];
  const next = options[(index + 1) % options.length];
  const Icon = current.icon;

  return (
    <button
      type="button"
      onClick={() => setThemePreference(next.value)}
      aria-label={`Tema: ${current.label}. ${next.label} temaya geç`}
      title={`Tema: ${current.label}`}
      className={cn(
        "border-line bg-surface text-muted hover:bg-surface-2 hover:text-text flex size-8 shrink-0 items-center justify-center rounded-md border transition",
        "focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      <Icon width={16} height={16} />
    </button>
  );
}

/** Üç seçenekli tema seçici. Ayarlar sayfasında kullanılır. */
export function ThemeSegmented() {
  const preference = useThemePreference();

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="border-line bg-surface inline-flex rounded-md border p-0.5"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const selected = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setThemePreference(value)}
            className={cn(
              "h-control-sm flex items-center gap-1.5 rounded-sm px-2.5 text-sm font-medium transition",
              "focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-1",
              selected ? "bg-surface-2 text-text" : "text-muted hover:text-text",
            )}
          >
            <Icon width={16} height={16} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
