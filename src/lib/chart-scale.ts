const STEPS = [1, 2, 2.5, 5, 10];

/**
 * Sıfırdan başlayan eksenin yuvarlak çizgileri; sonuncusu en büyük değere eşit ya da ondan büyüktür.
 * axisTicks(97_000) → [0, 25_000, 50_000, 75_000, 100_000]
 */
export function axisTicks(max: number, maxIntervals = 4): number[] {
  // 1'in altında aralık yok: eksende kuruş yazılmaz
  const rough = Math.max(max / maxIntervals, 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = (STEPS.find((s) => s * power >= rough) ?? 10) * power;
  const intervals = Math.max(Math.ceil(max / step), 1);
  return Array.from({ length: intervals + 1 }, (_, i) => i * step);
}
