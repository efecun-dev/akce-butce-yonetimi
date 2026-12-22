import type { ComponentType, SVGProps } from "react";

type IconBadgeProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** #RRGGBB; yoksa gri */
  color: string | null;
};

/** Renkli ikonun kendi rengi ve onun açık tonundan zemini (açık temada ikon koyulaşır) */
export function iconTint(color: string | null, strength = 16) {
  const tint = color ?? "var(--akce-muted)";
  return {
    color: `color-mix(in srgb, ${tint} var(--akce-icon-tint), var(--akce-text))`,
    backgroundColor: `color-mix(in srgb, ${tint} ${strength}%, transparent)`,
  };
}

/** Kendi renginin açık tonu üzerinde ikon: hesap ve kategori satırlarında kullanılır */
export function IconBadge({ icon: Icon, color }: IconBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-md"
      style={iconTint(color)}
    >
      <Icon width={17} height={17} strokeWidth={1.8} />
    </span>
  );
}
