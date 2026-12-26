import { describe, expect, it } from "vitest";
import { foldText } from "./fold-text";
import { currentMonth, shiftMonth } from "./month";
import {
  countFilters,
  emptyFilters,
  filtersHref,
  monthFilter,
  parseFilters,
  periodRange,
} from "./transaction-filters";

describe("parseFilters", () => {
  it("boş adreste hiçbir filtre açık değildir", () => {
    expect(parseFilters({})).toEqual(emptyFilters);
  });

  it("adresi okur, aynı adresi geri yazar", () => {
    const href =
      "/islemler?ara=market&donem=ozel&bas=2026-11-01&son=2026-11-15&tur=gider&hesap=h1&kategori=k1&sayfa=3";
    const filters = parseFilters(Object.fromEntries(new URL(href, "http://x").searchParams));
    expect(filters).toEqual({
      search: "market",
      period: "ozel",
      from: "2026-11-01",
      to: "2026-11-15",
      type: "EXPENSE",
      accountId: "h1",
      categoryId: "k1",
      page: 3,
    });
    expect(filtersHref(filters)).toBe(href);
    expect(countFilters(filters)).toBe(4);
  });

  it("tanımadığı ve bozuk değerleri yok sayar", () => {
    expect(
      parseFilters({ donem: "toString", tur: "constructor", sayfa: "-2", hesap: " ", ara: "  " }),
    ).toEqual(emptyFilters);
    expect(parseFilters({ sayfa: "1.5" }).page).toBe(1);
    expect(parseFilters({ ara: ["a", "b"] }).search).toBe("a");
    expect(parseFilters({ ara: "x".repeat(500) }).search).toHaveLength(100);
  });

  it("tarih aralığında iki geçerli gün ister, ters verilmişse çevirir", () => {
    const range = (bas?: string, son?: string) => {
      const { period, from, to } = parseFilters({ donem: "ozel", bas, son });
      return [period, from, to];
    };
    expect(range("2026-12-20", "2026-12-01")).toEqual(["ozel", "2026-12-01", "2026-12-20"]);
    expect(range("2026-12-20")).toEqual([null, null, null]);
    expect(range("2026-02-30", "2026-03-01")).toEqual([null, null, null]);
    // Hazır dönemde adresteki günler kullanılmaz
    expect(parseFilters({ donem: "bu-ay", bas: "2026-12-01", son: "2026-12-02" })).toMatchObject({
      period: "bu-ay",
      from: null,
      to: null,
    });
  });

  it("transferde kategori filtresi olmaz", () => {
    expect(parseFilters({ tur: "transfer", kategori: "k1" }).categoryId).toBeNull();
  });
});

describe("filtersHref", () => {
  it("varsayılanları yazmaz, özel karakterleri kaçırır", () => {
    expect(filtersHref(emptyFilters)).toBe("/islemler");
    const search = "A&B %50 ışık";
    const href = filtersHref({ ...emptyFilters, search });
    expect(new URL(href, "http://x").searchParams.get("ara")).toBe(search);
  });
});

describe("periodRange", () => {
  const range = (period: Parameters<typeof periodRange>[0]["period"], today: string) => {
    const result = periodRange({ period, from: null, to: null }, today);
    return result && [result.from, result.to];
  };

  it("ayın ve yılın ilk ve son gününü verir", () => {
    expect(range("bu-ay", "2026-12-24")).toEqual(["2026-12-01", "2026-12-31"]);
    expect(range("bu-ay", "2028-02-10")).toEqual(["2028-02-01", "2028-02-29"]);
    expect(range("gecen-ay", "2027-01-31")).toEqual(["2026-12-01", "2026-12-31"]);
    expect(range("gecen-ay", "2026-03-31")).toEqual(["2026-02-01", "2026-02-28"]);
    expect(range("bu-yil", "2026-12-24")).toEqual(["2026-01-01", "2026-12-31"]);
    expect(range("gecen-yil", "2026-12-24")).toEqual(["2025-01-01", "2025-12-31"]);
  });

  it("son 30 gün bugünle birlikte sayılır", () => {
    expect(range("son-30-gun", "2026-12-30")).toEqual(["2026-12-01", "2026-12-30"]);
  });

  it("dönem yoksa sınır da yoktur", () => {
    expect(range(null, "2026-12-24")).toBeNull();
  });
});

describe("foldText", () => {
  it("Türkçe harfleri ve büyük küçük harfi eşitler", () => {
    expect(["IŞIK", "ışık", "isik", "İŞİK"].map(foldText)).toEqual(Array(4).fill("isik"));
    expect(foldText("Çağrı ÖĞÜN kâğıt")).toBe("cagri ogun kagit");
    // Ayrı yazılmış birleşik işaret (Mac'ten yapıştırılan metin)
    expect(foldText("u\u0308zu\u0308m")).toBe("uzum");
  });
});

describe("monthFilter", () => {
  it("içinde bulunulan ay hazır dönem, öbürleri adresten geri okunabilen tarih aralığıdır", () => {
    expect(monthFilter(currentMonth())).toEqual({ period: "bu-ay", from: null, to: null });
    expect(monthFilter("2024-02")).toEqual({
      period: "ozel",
      from: "2024-02-01",
      to: "2024-02-29",
    });
    // Seçilebilen en ileri ayın son günü işlem girilebilen günleri aşar
    const last = { ...emptyFilters, ...monthFilter(shiftMonth(currentMonth(), 12)) };
    const params = Object.fromEntries(new URLSearchParams(filtersHref(last).split("?")[1]));
    expect(parseFilters(params)).toEqual(last);
  });
});
