import { cn } from "@/lib/cn";

/** Ad soyaddan baş harfler: "Efe Can Yılmaz" → "EY" */
export function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toLocaleUpperCase("tr-TR") || "?";
}

type AvatarProps = {
  name?: string | null;
  image?: string | null;
  size: number;
  className?: string;
};

/** Profil fotoğrafı, yoksa baş harfler */
export function Avatar({ name, image, size, className }: AvatarProps) {
  if (image) {
    // Google profil fotoğrafı; next/image için dış alan adı tanımlamaya gerek kalmasın diye düz img
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "bg-surface-2 flex shrink-0 items-center justify-center rounded-full font-semibold",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
