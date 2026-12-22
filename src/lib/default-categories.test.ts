import { describe, expect, it } from "vitest";
import { defaultCategories } from "./default-categories";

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

  it("adlar 40 karakteri geçmez, renkler #RRGGBB biçimindedir", () => {
    for (const category of groups.flat()) {
      expect(category.color).toMatch(/^#[0-9A-F]{6}$/);
      for (const { name } of [category, ...(category.children ?? [])]) {
        expect(name.length).toBeLessThanOrEqual(40);
      }
    }
  });
});
