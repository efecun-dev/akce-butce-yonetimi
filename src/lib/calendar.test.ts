import { describe, expect, it } from "vitest";
import { addDays, addMonths, isDateKey, monthGrid, todayKey, weekdayIndex } from "./calendar";

describe("takvim günleri", () => {
  it("bugünü Türkiye saatine göre verir", () => {
    expect(todayKey(new Date("2026-12-24T20:59:00Z"))).toBe("2026-12-24");
    expect(todayKey(new Date("2026-12-24T21:00:00Z"))).toBe("2026-12-25");
  });

  it("olmayan günü ve bozuk biçimi reddeder", () => {
    expect(isDateKey("2028-02-29")).toBe(true);
    for (const bad of ["2026-02-29", "2026-13-01", "24.12.2026", "2026-1-5", ""]) {
      expect(isDateKey(bad)).toBe(false);
    }
  });

  it("gün ve ay ekler, ay sonunu taşırmaz", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2026-12-31", 12)).toBe("2027-12-31");
  });

  it("ay takvimi Pazartesi başlar ve ayın bütün günlerini içerir", () => {
    const weeks = monthGrid("2026-12-24");
    expect(weeks).toHaveLength(6);
    expect(weeks[0][0]).toBe("2026-11-30");
    expect(weeks.every((week) => weekdayIndex(week[0]) === 0)).toBe(true);
    expect(weeks.flat().filter((day) => day.startsWith("2026-12"))).toHaveLength(31);
  });
});
