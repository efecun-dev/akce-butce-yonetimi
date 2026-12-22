import { describe, expect, it } from "vitest";
import { defaultCategories } from "./default-categories";
import { colorPalette, incomePalette } from "./palette";

const sets = Object.entries(defaultCategories);

describe.each(sets)("%s varsayılan kategorileri", (_type, set) => {
  const groups = [set.income, set.expense];

  it("hem gelir hem gider içerir", () => {
    expect(set.income.length).toBeGreaterThan(0);
    expect(set.expense.length).toBeGreaterThan(0);
  });

  it("aynı türde aynı ad iki kez geçmez", () => {
    for (const group of groups) {
      const names = group.flatMap((c) => [c.name, ...(c.children ?? []).map((k) => k.name)]);
      expect(new Set(names.map((n) => n.toLocaleLowerCase("tr-TR"))).size).toBe(names.length);
    }
  });

  it("renkler seçim paletinde bulunur", () => {
    const values = (palette: typeof colorPalette) => palette.map((c) => c.value);
    expect(values(incomePalette)).toEqual(expect.arrayContaining(set.income.map((c) => c.color)));
    expect(values(colorPalette)).toEqual(expect.arrayContaining(set.expense.map((c) => c.color)));
  });

  it("adlar 40 karakteri geçmez", () => {
    for (const category of groups.flat()) {
      for (const { name } of [category, ...(category.children ?? [])]) {
        expect(name.length).toBeLessThanOrEqual(40);
      }
    }
  });
});
