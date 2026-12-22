import { describe, expect, it } from "vitest";
import { accountBalance, fromKurus, summarizeBalances, toKurus } from "./account-balance";

describe("toKurus / fromKurus", () => {
  it("kayan nokta hatası olmadan çevirir", () => {
    expect(toKurus("0.1") + toKurus("0.2")).toBe(30);
    expect(toKurus(1.005e3)).toBe(100500);
    expect(toKurus("999999999999.99")).toBe(99999999999999);
    expect(toKurus(null)).toBe(0);
  });

  it("sayı olmayan ve güvenli aralığı aşan tutarda hata verir", () => {
    expect(() => toKurus("abc")).toThrow("Geçersiz tutar");
    expect(() => toKurus("99999999999999999")).toThrow("Geçersiz tutar");
  });

  it("kuruşu iki haneyle yazar", () => {
    expect(fromKurus(1245075)).toBe("12450.75");
    expect(fromKurus(-5)).toBe("-0.05");
    expect(fromKurus(0)).toBe("0.00");
  });
});

describe("accountBalance", () => {
  it("işlem yoksa açılış bakiyesidir", () => {
    expect(accountBalance({ opening: "24500" })).toBe(2450000);
  });

  it("gelir ve gelen transfer ekler, gider ve giden transfer düşer", () => {
    expect(
      accountBalance({
        opening: "1000.50",
        income: "500",
        expense: "200.25",
        transferOut: "300",
        transferIn: "50",
      }),
    ).toBe(105025);
  });

  it("borçlu açılan hesapta gelen transfer borcu azaltır", () => {
    expect(accountBalance({ opening: "-3000", expense: "250.5", transferIn: "1000" })).toBe(
      -225050,
    );
  });
});

describe("summarizeBalances", () => {
  it("borcu ayrı toplar, net varlık eksi borçtur", () => {
    expect(summarizeBalances([10000, 2500, -4000])).toEqual({
      assets: 12500,
      debts: 4000,
      net: 8500,
    });
  });

  it("hesap yoksa hepsi sıfır, yalnızca borç varsa net eksidir", () => {
    expect(summarizeBalances([])).toEqual({ assets: 0, debts: 0, net: 0 });
    expect(summarizeBalances([0, -4000])).toEqual({ assets: 0, debts: 4000, net: -4000 });
  });
});
