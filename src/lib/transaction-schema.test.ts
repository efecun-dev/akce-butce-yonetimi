import { describe, expect, it } from "vitest";
import { addDays, todayKey } from "./calendar";
import { entrySchema, maxDate } from "./transaction-schema";

const base = {
  type: "EXPENSE",
  amount: "1.250,50",
  date: "2026-12-01",
  accountId: "a",
  categoryId: "c",
  note: "",
};
const errorOf = (input: object) =>
  entrySchema.safeParse({ ...base, ...input }).error?.issues.map((i) => i.message);

describe("entrySchema", () => {
  it("tutarı kuruşa çevirir, boş açıklamayı null yapar", () => {
    expect(entrySchema.parse(base)).toMatchObject({ amount: 125050, note: null });
    expect(entrySchema.parse({ ...base, note: "  Pazar alışverişi " }).note).toBe(
      "Pazar alışverişi",
    );
  });

  it("boş, bozuk, sıfır, eksi ve çok büyük tutarı reddeder", () => {
    expect(errorOf({ amount: " " })).toEqual(["Tutarı yaz."]);
    expect(errorOf({ amount: "yüz" })).toEqual(["Tutarı 1.250,50 gibi yaz."]);
    expect(errorOf({ amount: "0,00" })).toEqual(["Tutar sıfırdan büyük olmalı."]);
    expect(errorOf({ amount: "-5" })).toEqual(["Tutar sıfırdan büyük olmalı."]);
    expect(errorOf({ amount: "1000000000000" })).toEqual(["Tutar çok büyük."]);
  });

  it("bozuk ve bir yıldan ileri tarihi reddeder", () => {
    expect(errorOf({ date: "2026-02-30" })).toEqual(["Bir tarih seç."]);
    expect(errorOf({ date: addDays(maxDate(), 1) })).toHaveLength(1);
    expect(errorOf({ date: "1999-12-31" })).toHaveLength(1);
    expect(errorOf({ date: maxDate() })).toBeUndefined();
    expect(errorOf({ date: todayKey() })).toBeUndefined();
  });

  it("hesap, kategori ve türü zorunlu tutar, transferi kabul etmez", () => {
    expect(errorOf({ accountId: "", categoryId: "" })).toEqual([
      "Bir hesap seç.",
      "Bir kategori seç.",
    ]);
    expect(errorOf({ type: "TRANSFER" })).toEqual(["Gelir ya da gider seç."]);
    expect(errorOf({ note: "a".repeat(201) })).toHaveLength(1);
  });
});
