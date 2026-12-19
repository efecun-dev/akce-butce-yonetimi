import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDayLabel,
  formatMoney,
  formatMonth,
  formatPercent,
  formatShare,
  formatTime,
  parseMoney,
} from "./format";

describe("formatMoney", () => {
  it("kuruşlu tutarı tr-TR biçiminde yazar", () => {
    expect(formatMoney(12450.75)).toBe("₺12.450,75");
  });
  it("tam sayıda kuruşu gizler", () => {
    expect(formatMoney(100000)).toBe("₺100.000");
  });
  it("istenirse kuruşu her zaman gösterir", () => {
    expect(formatMoney(100000, { decimals: 2 })).toBe("₺100.000,00");
  });
  it("Decimal'den gelen string değeri kabul eder", () => {
    expect(formatMoney("1234.5")).toBe("₺1.234,50");
  });
  it("negatif tutarı eksi işaretiyle yazar", () => {
    expect(formatMoney(-77500)).toBe("-₺77.500");
  });
  it("istenirse pozitif işaret ekler", () => {
    expect(formatMoney(500, { showSign: true })).toBe("+₺500");
    expect(formatMoney(0, { showSign: true })).toBe("₺0");
  });
  it("büyük tutarları kısaltır", () => {
    expect(formatMoney(2750000, { compact: true })).toBe("₺2,8\u00a0Mn"); // Intl araya bölünmez boşluk koyar
  });
  it("geçersiz string için hata verir", () => {
    expect(() => formatMoney("abc")).toThrow(TypeError);
  });
});

describe("parseMoney", () => {
  it.each([
    ["12.450,75", 12450.75],
    ["12450,75", 12450.75],
    ["₺ 12.450", 12450],
    ["1.000", 1000],
    ["12.450.000", 12450000],
    ["-250,5", -250.5],
    ["+40", 40],
    ["12450.75", 12450.75],
    ["750 TL", 750],
    ["0,99", 0.99],
  ])("%s → %d", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it.each(["", "abc", "12,3,4", "1,234", "12.34.5", "12,"])("%s geçersizdir", (input) => {
    expect(parseMoney(input)).toBeNull();
  });
});

describe("formatPercent ve formatShare", () => {
  it("oranı Türkçe yüzde olarak yazar", () => {
    expect(formatPercent(0.22)).toBe("%22,0");
    expect(formatPercent(0.4073, 1)).toBe("%40,7");
  });
  it("payın toplamdaki oranını verir", () => {
    expect(formatShare(22000, 100000)).toBe("%22,0");
    expect(formatShare(10, 0)).toBe("%0,0");
  });
});

describe("tarih yardımcıları", () => {
  // 5 Aralık 2026 13:30 İstanbul saati
  const date = new Date("2026-12-05T10:30:00Z");

  it("tarihi stillerine göre yazar", () => {
    expect(formatDate(date)).toBe("5 Ara 2026");
    expect(formatDate(date, "numeric")).toBe("05.12.2026");
    expect(formatDate(date, "long")).toBe("5 Aralık 2026");
    expect(formatDate(date, "full")).toBe("5 Aralık 2026 Cumartesi");
  });
  it("ay ve saati yazar", () => {
    expect(formatMonth(date)).toBe("Aralık 2026");
    expect(formatTime(date)).toBe("13:30");
  });
  it("İstanbul saatine göre gün değiştirir", () => {
    // UTC'de 4 Aralık 22:30, İstanbul'da 5 Aralık 01:30
    expect(formatDate("2026-12-04T22:30:00Z", "numeric")).toBe("05.12.2026");
  });
  it("bugün ve dün etiketlerini verir", () => {
    const now = new Date("2026-12-19T09:00:00Z");
    expect(formatDayLabel("2026-12-19T06:00:00Z", now)).toBe("Bugün");
    expect(formatDayLabel("2026-12-18T20:00:00Z", now)).toBe("Dün");
    expect(formatDayLabel("2026-12-05T10:00:00Z", now)).toBe("5 Aralık 2026");
  });
});
