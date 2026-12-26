import { cn } from "@/lib/cn";

const tones = { ok: "bg-primary", near: "bg-warn", over: "bg-error" };

type ProgressBarProps = {
  /** 0 boş, 1 dolu; 1'den büyükse dolu görünür */
  ratio: number;
  status?: keyof typeof tones;
};

/** İnce doluluk çubuğu. Yalnızca görseldir: değeri yanında yazıyla da verilmelidir. */
export function ProgressBar({ ratio, status = "ok" }: ProgressBarProps) {
  const width = Math.min(Math.max(ratio, 0), 1) * 100;
  return (
    <span
      aria-hidden="true"
      className="bg-surface-2 block h-1.5 w-full overflow-hidden rounded-full"
    >
      <span
        className={cn("block h-full rounded-full transition-[width] duration-300", tones[status])}
        // Az da olsa harcama varsa çubuk boş görünmesin
        style={{ width: width > 0 ? `max(${width}%, 0.375rem)` : 0 }}
      />
    </span>
  );
}
