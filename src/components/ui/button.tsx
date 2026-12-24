import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-fg hover:brightness-110",
  secondary: "border border-line bg-surface text-text hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-text",
  danger: "bg-error text-bg hover:brightness-110",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-control-sm px-2.5 text-xs",
  md: "h-control px-3.5 text-sm",
  lg: "h-control-lg px-4 text-sm",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Düğme görünümü; düğme gibi duran bağlantılarda (Link) da kullanılır */
export function buttonClass(
  { variant = "primary", size = "md" }: Pick<ButtonProps, "variant" | "size"> = {},
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition",
    "focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({ variant, size, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...props} />;
}
