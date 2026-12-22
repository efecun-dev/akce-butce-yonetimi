import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Input ve Select için ortak alan sarmalayıcısı: etiket, yardım metni ve hata. */
export type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

export function Field({ id, label, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-error text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const controlClass = cn(
  "h-control w-full rounded-md border border-line bg-surface px-2.5 text-sm text-text",
  "placeholder:text-muted/70 transition",
  "focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary/40",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-error",
);

export function describedBy(id: string, hint?: string, error?: string) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
