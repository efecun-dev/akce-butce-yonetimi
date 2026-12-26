type ProgressBarProps = {
  /** 0 boş, 1 dolu; 1'den büyükse dolu görünür */
  ratio: number;
  /** #RRGGBB; yoksa ana renk */
  color?: string | null;
};

/** İnce doluluk çubuğu. Yalnızca görseldir: değeri yanında yazıyla da verilmelidir. */
export function ProgressBar({ ratio, color }: ProgressBarProps) {
  const width = Math.min(Math.max(ratio, 0), 1) * 100;
  return (
    <span
      aria-hidden="true"
      className="bg-surface-2 block h-1.5 w-full overflow-hidden rounded-full"
    >
      <span
        className="bg-primary block h-full rounded-full transition-[width] duration-300"
        style={{
          // Az da olsa harcama varsa çubuk boş görünmesin
          width: width > 0 ? `max(${width}%, 0.375rem)` : 0,
          ...(color && {
            backgroundColor: `color-mix(in srgb, ${color} var(--akce-icon-tint), var(--akce-text))`,
          }),
        }}
      />
    </span>
  );
}
