import { describe, expect, it } from "vitest";
import { colorPalette, suggestColor } from "./palette";

describe("suggestColor", () => {
  it("hiç renk kullanılmadıysa ilk rengi verir", () => {
    expect(suggestColor(colorPalette, [])).toBe("#6CA6F5");
  });

  it("kullanılmamış ilk rengi, hepsi kullanıldıysa en az geçeni verir", () => {
    expect(suggestColor(colorPalette, ["#6CA6F5", "#5cc8d6", null])).toBe("#3DDC97");
    const all = colorPalette.map((c) => c.value);
    expect(suggestColor(colorPalette, [...all, ...all.slice(0, 3)])).toBe("#F5C451");
  });
});
