import { describe, expect, it } from "vitest";
import { advance, recurrenceSchema } from "./recurrence";

const monthly = {
  frequency: "MONTHLY" as const,
  startDate: "2026-10-31",
  nextDate: "2026-10-31",
  endDate: null,
};

describe("advance", () => {
  it("bugün dahil geçen günleri verir, kısa aydan sonra 31'ine döner", () => {
    expect(advance(monthly, "2027-03-30")).toEqual({
      due: ["2026-10-31", "2026-11-30", "2026-12-31", "2027-01-31", "2027-02-28"],
      nextDate: "2027-03-31",
    });
    expect(advance(monthly, "2026-10-31").due).toEqual(["2026-10-31"]);
  });

  it("daha önce eklenenleri yinelemez", () => {
    expect(advance({ ...monthly, nextDate: "2027-02-28" }, "2027-03-01")).toEqual({
      due: ["2027-02-28"],
      nextDate: "2027-03-31",
    });
  });

  it("günü gelmediyse hiçbir şey eklemez", () => {
    expect(advance(monthly, "2026-10-30")).toEqual({ due: [], nextDate: "2026-10-31" });
  });

  it("bitiş gününü dahil eder, sonrasını eklemez", () => {
    expect(advance({ ...monthly, endDate: "2026-11-30" }, "2027-01-05")).toEqual({
      due: ["2026-10-31", "2026-11-30"],
      nextDate: "2027-01-31",
    });
  });

  it("haftalık ve yıllık ilerler, 29 Şubat artık yılda geri gelir", () => {
    const from = (frequency: "WEEKLY" | "YEARLY", day: string, today: string) =>
      advance({ frequency, startDate: day, nextDate: day, endDate: null }, today);
    expect(from("WEEKLY", "2026-12-24", "2027-01-07").due).toEqual([
      "2026-12-24",
      "2026-12-31",
      "2027-01-07",
    ]);
    expect(from("YEARLY", "2024-02-29", "2027-03-01")).toEqual({
      due: ["2024-02-29", "2025-02-28", "2026-02-28", "2027-02-28"],
      nextDate: "2028-02-29",
    });
  });
});

describe("recurrenceSchema", () => {
  it("boş bitişi süresiz sayar, bozuk değerleri reddeder", () => {
    expect(recurrenceSchema.parse({ frequency: "WEEKLY", endDate: "" }).endDate).toBeNull();
    expect(recurrenceSchema.safeParse({ frequency: "DAILY", endDate: "" }).success).toBe(false);
    expect(recurrenceSchema.safeParse({ frequency: "WEEKLY", endDate: "2026-02-30" }).success).toBe(
      false,
    );
  });
});
