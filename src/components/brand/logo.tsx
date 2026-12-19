import Image from "next/image";
import { cn } from "@/lib/cn";

type LogoProps = {
  /** İşaretin piksel boyutu */
  size?: number;
  /** "Akçe" yazısını gösterir */
  withWordmark?: boolean;
  className?: string;
};

export function Logo({ size = 32, withWordmark = true, className }: LogoProps) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ gap: Math.round(size * 0.25) }}
    >
      <Image
        src="/brand/akce-mark.png"
        alt={withWordmark ? "" : "Akçe"}
        width={size}
        height={size}
        className="block shrink-0"
        priority
      />
      {withWordmark && (
        <span
          className="font-display leading-none font-bold tracking-tight"
          style={{ fontSize: Math.round(size * 0.75) }}
        >
          Akçe
        </span>
      )}
    </span>
  );
}
