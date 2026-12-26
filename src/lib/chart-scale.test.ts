import { describe, expect, it } from "vitest";
import { axisTicks } from "./chart-scale";

describe("axisTicks", () => {
  it("yuvarlak aralıklarla en büyük değeri kapsar", () => {
    expect(axisTicks(97_000)).toEqual([0, 25_000, 50_000, 75_000, 100_000]);
    expect(axisTicks(100_000)).toEqual([0, 25_000, 50_000, 75_000, 100_000]);
    expect(axisTicks(100_100)).toEqual([0, 50_000, 100_000, 150_000]);
    expect(axisTicks(2_750_000)).toEqual([0, 1_000_000, 2_000_000, 3_000_000]);
  });

  it("çok küçük ve çok büyük değerlerde de en çok dört aralık verir", () => {
    expect(axisTicks(0)).toEqual([0, 1]);
    expect(axisTicks(0.5)).toEqual([0, 1]);
    for (const max of [1, 3, 7, 11, 99, 101, 12_345.67, 999_999_999_999.99]) {
      const ticks = axisTicks(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
    }
  });
});
