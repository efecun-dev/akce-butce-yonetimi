import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { controlClass, describedBy, Field } from "./field";

export type InputProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Giriş kutusunun kendisine; className etiketli alanın tamamına uygulanır */
  inputClassName?: string;
};

export function Input({ id, label, hint, error, className, inputClassName, ...props }: InputProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(controlClass, inputClassName)}
        {...props}
      />
    </Field>
  );
}
