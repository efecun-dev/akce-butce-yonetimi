import { describe, expect, it } from "vitest";
import { accountSchema, toAccountData } from "./account-schema";

const base = { name: "Vadesiz hesap", type: "BANK", color: "#6CA6F5", amount: "12.450,75" };
const opening = (input: object) =>
  toAccountData(accountSchema.parse({ ...base, ...input })).openingBalance;
const amountError = (amount: string) =>
  accountSchema.safeParse({ ...base, amount }).error?.issues[0]?.message;

describe("accountSchema", () => {
  it("Türkçe yazılan tutarı veritabanı biçimine çevirir", () => {
    expect(opening({})).toBe("12450.75");
    expect(opening({ amount: "-250,5" })).toBe("-250.50");
  });

  it("boş tutar sıfırdır", () => {
    expect(opening({ amount: " " })).toBe("0.00");
    expect(opening({ type: "CREDIT_CARD", amount: "" })).toBe("0.00");
  });

  it("kredi kartı borcunu eksi bakiye yapar", () => {
    expect(opening({ type: "CREDIT_CARD", amount: "3.000" })).toBe("-3000.00");
  });

  it("anlaşılmayan ve çok büyük tutarı reddeder", () => {
    expect(amountError("on lira")).toContain("12.450,75");
    expect(amountError("1.000.000.000.000")).toBe("Tutar çok büyük.");
  });

  it("bilinmeyen türü ve bozuk rengi reddeder", () => {
    expect(accountSchema.safeParse({ ...base, type: "KRIPTO" }).success).toBe(false);
    expect(accountSchema.safeParse({ ...base, color: "red" }).success).toBe(false);
  });
});
