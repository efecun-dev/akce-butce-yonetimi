import { describe, expect, it } from "vitest";
import { describeChange } from "./month-change";

const text = (current: number, previous: number, isComplete = true) =>
  describeChange({ current, previous, previousName: "Kasım", isComplete });

describe("describeChange", () => {
  it("biten ayda değişimi yüzde olarak yazar", () => {
    expect(text(108_200, 100_000)).toBe("Kasım ayına göre %8,2 arttı");
    expect(text(75_000, 100_000)).toBe("Kasım ayına göre %25,0 azaldı");
    expect(text(100_000, 100_000)).toBe("Kasım ayıyla aynı");
    expect(text(1_000_001, 1_000_000)).toBe("Kasım ayına göre %0,1’den az arttı");
  });

  it("süren ayda ve taraflardan biri sıfırken önceki ayın tutarını yazar", () => {
    expect(text(5_000, 9_950_000, false)).toBe("Kasım ayında ₺99.500");
    expect(text(5_000, 0)).toBe("Kasım ayında ₺0");
    expect(text(0, 5_050)).toBe("Kasım ayında ₺50,50");
  });
});
