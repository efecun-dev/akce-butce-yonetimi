import Image from "next/image";

type LogoProps = {
  /** İşaretin piksel boyutu */
  size?: number;
  /** "Akçe" yazısını gösterir */
  withWordmark?: boolean;
  className?: string;
};

export function Logo({ size = 32, withWordmark = true, className = "" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Image
        src="/brand/akce-mark.png"
        alt={withWordmark ? "" : "Akçe"}
        width={size}
        height={size}
        priority
      />
      {withWordmark && (
        <span
          className="font-display font-bold tracking-tight"
          style={{ fontSize: Math.round(size * 0.75) }}
        >
          Akçe
        </span>
      )}
    </span>
  );
}
