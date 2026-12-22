import { describe, expect, it } from "vitest";
import { categorySchema, isSameName } from "./category-schema";

const base = { name: " Market ", kind: "EXPENSE", parentId: "", color: "#F5C451", icon: "market" };
const errorOf = (input: object) =>
  categorySchema.safeParse({ ...base, ...input }).error?.issues[0]?.message;

describe("categorySchema", () => {
  it("adı kırpar, boş üst kategoriyi null yapar", () => {
    expect(categorySchema.parse(base)).toMatchObject({ name: "Market", parentId: null });
    expect(categorySchema.parse({ ...base, parentId: "abc" }).parentId).toBe("abc");
  });

  it("kısa adı, bozuk rengi, bilinmeyen türü ve ikonu reddeder", () => {
    expect(errorOf({ name: " a " })).toBe("Ad en az 2 karakter olmalı.");
    expect(errorOf({ color: "red" })).toBe("Bir renk seç.");
    expect(errorOf({ kind: "TRANSFER" })).toBe("Gelir ya da gider seç.");
    expect(errorOf({ icon: "yok" })).toBe("Bir ikon seç.");
  });
});

describe("isSameName", () => {
  it("Türkçe harfleri doğru eşler", () => {
    expect(isSameName("İNTERNET", "internet")).toBe(true);
    expect(isSameName("ISINMA", "ısınma ")).toBe(true);
    expect(isSameName("ISINMA", "isinma")).toBe(false);
  });
});
