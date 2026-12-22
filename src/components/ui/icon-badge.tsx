import type { ComponentType, SVGProps } from "react";

type IconBadgeProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** #RRGGBB; yoksa gri */
  color: string | null;
};

/** Kendi renginin açık tonu üzerinde ikon: hesap ve kategori satırlarında kullanılır */
export function IconBadge({ icon: Icon, color }: IconBadgeProps) {
  const tint = color ?? "var(--akce-muted)";
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-md"
      style={{
        color: `color-mix(in srgb, ${tint} var(--akce-icon-tint), var(--akce-text))`,
        backgroundColor: `color-mix(in srgb, ${tint} 16%, transparent)`,
      }}
    >
      <Icon width={17} height={17} strokeWidth={1.8} />
    </span>
  );
}
