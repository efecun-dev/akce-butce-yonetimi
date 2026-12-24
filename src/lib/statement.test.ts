import { describe, expect, it } from "vitest";
import { decodeCsv, isPlainText, parseCsv } from "./csv";
import { parseAmount, parseDate, readEntries, readTable } from "./statement";

const bytes = (text: string) => new TextEncoder().encode(text);
const cells = (text: string) => parseCsv(text).map((row) => row.cells);

/** Dosyayı baştan sona okur: [tarih, kuruş, açıklama] */
function read(text: string, positiveIsExpense = false) {
  const { table, columns } = readTable(parseCsv(text));
  const { entries, skippedLines } = readEntries(table, columns, positiveIsExpense);
  return { entries: entries.map((e) => [e.date, e.amount, e.note]), skippedLines };
}

describe("parseCsv", () => {
  it("ayracı bulur; Türkçe ondalık virgülü ayraç sanmaz", () => {
    expect(cells("Tarih;Tutar\n24.12.2026;-50,00\n23.12.2026;1.250,50")[2]).toEqual([
      "23.12.2026",
      "1.250,50",
    ]);
    expect(cells('a,b\n"1.250,50",x')).toEqual([
      ["a", "b"],
      ["1.250,50", "x"],
    ]);
    expect(cells("a\tb\n1\t2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("tırnak içindeki ayracı, satır sonunu ve çift tırnağı korur", () => {
    expect(cells('a;b\r\n"x;1\r\ny";"o ""en"" iyi"\r\nCAFE "NERO";2')).toEqual([
      ["a", "b"],
      ["x;1\r\ny", 'o "en" iyi'],
      ['CAFE "NERO"', "2"],
    ]);
  });

  it("boş satırları atlar ama satır numarasını korur; sep= satırını veri saymaz", () => {
    expect(parseCsv("a;b\n\n;\n1;2\n").map((row) => row.line)).toEqual([1, 4]);
    expect(parseCsv("sep=;\r\na;b")).toEqual([{ line: 2, cells: ["a", "b"] }]);
    expect(parseCsv('a;b\n"x\ny";1\n2;3').map((row) => row.line)).toEqual([1, 2, 4]);
    expect(parseCsv("")).toEqual([]);
  });
});

describe("decodeCsv", () => {
  it("UTF-8 ve Türkçe Windows harflerini okur", () => {
    expect(decodeCsv(bytes("\uFEFFİşlem"))).toBe("İşlem");
    // Windows-1254: İ=DD ş=FE ğ=F0
    expect(decodeCsv(new Uint8Array([0xdd, 0xfe, 0x6c, 0x65, 0x6d, 0xf0]))).toBe("İşlemğ");
    expect(decodeCsv(new Uint8Array([0xff, 0xfe, 0x5f, 0x01]))).toBe("ş");
  });

  it("Excel, PDF ve web sayfasını ayırt eder", () => {
    expect(isPlainText(new Uint8Array([0x50, 0x4b, 3, 4]))).toBe(false);
    expect(isPlainText(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toBe(false);
    expect(isPlainText(bytes("%PDF-1.7"))).toBe(false);
    expect(isPlainText(bytes("\n<html><table>"))).toBe(false);
    expect(isPlainText(bytes("Tarih;Tutar"))).toBe(true);
  });
});

describe("parseAmount", () => {
  it.each([
    ["1.250,50", 125050],
    ["-1.250,50 TL", -125050],
    ["₺ 45.000", 4500000],
    ["1,250.50", 125050],
    ["1250.5", 125050],
    ["- 50,00", -5000],
    ["−50,00", -5000],
    ["50,00-", -5000],
    ["(50,00)", -5000],
    ["+7", 700],
    ["TRY 0,29", 29],
    ["-0,00", 0],
  ])("%s", (text, kurus) => expect(parseAmount(text)).toBe(kurus));

  it.each(["", "abc", "1.2.3", "12,345,6", "24.12.2026", "1.250,505"])("%s okunmaz", (text) =>
    expect(parseAmount(text)).toBeNull(),
  );
});

describe("parseDate", () => {
  it.each([
    "24.12.2026",
    "24/12/2026-14:05:11",
    "24-12-26",
    "24.12.2026 14:05",
    "2026-12-24T14:05:00",
    "20261224",
    "24 Aralık 2026",
    "24-Dec-2026",
  ])("%s", (text) => expect(parseDate(text)).toBe("2026-12-24"));

  it.each(["", "31.02.2026", "24.12", "24.12.20261", "24 foo 2026", "1.250,50"])(
    "%s okunmaz",
    (text) => expect(parseDate(text)).toBeNull(),
  );
});

describe("ekstre okuma", () => {
  it("başlıktan önceki satırları geçer, bakiyeyi tutar sanmaz, toplam satırını atlar", () => {
    const text = [
      "ÖRNEK BANK A.Ş.",
      "Hesap;TR00 0000;Dönem;01.12.2026",
      "",
      "Valör Tarihi;İşlem Tarihi;Açıklama;Bakiye;İşlem Tutarı (TL)",
      "25.12.2026;24.12.2026;MİGROS   ATAŞEHİR;950,00;-50,00",
      "23.12.2026;23.12.2026;MAAŞ;1.000,00;45.000,00",
      ";;TOPLAM;;44.950,00",
    ].join("\n");
    expect(read(text)).toEqual({
      entries: [
        ["2026-12-24", -5000, "MİGROS ATAŞEHİR"],
        ["2026-12-23", 4500000, "MAAŞ"],
      ],
      skippedLines: [7],
    });
  });

  it("borç ve alacağı ayrı sütunlardan okur", () => {
    const text =
      "Tarih;Açıklama;Borç;Alacak;Bakiye\n24.12.2026;Kira;15.000,00;;1\n23.12.2026;Maaş;0,00;45.000,00;2";
    expect(read(text).entries).toEqual([
      ["2026-12-24", -1500000, "Kira"],
      ["2026-12-23", 4500000, "Maaş"],
    ]);
  });

  it("yönü B/A sütunundan okur", () => {
    const text =
      "Tarih;Açıklama;Tutar;Borç/Alacak\n24.12.2026;Kira;15.000,00;B\n23.12.2026;Maaş;45.000,00;A";
    expect(read(text).entries.map((e) => e[1])).toEqual([-1500000, 4500000]);
  });

  it("kredi kartında artı tutarı gider sayar", () => {
    const text =
      'İşlem Tarihi,İşlem,Tutar\n24/12/2026,NETFLIX,"229,99"\n20/12/2026,ÖDEME,"-1.000,00"';
    expect(read(text, true).entries).toEqual([
      ["2026-12-24", -22999, "NETFLIX"],
      ["2026-12-20", 100000, "ÖDEME"],
    ]);
  });

  it("başlıksız dosyada sütunları içerikten bulur; referans numarasını tutar sanmaz", () => {
    const text = "884512;24.12.2026;Market alışverişi;-50,00\n884513;23.12.2026;Fırın;-12,50";
    expect(read(text).entries).toEqual([
      ["2026-12-24", -5000, "Market alışverişi"],
      ["2026-12-23", -1250, "Fırın"],
    ]);
  });

  it("ay önce yazılmış tarihleri sütunun bütününden anlar", () => {
    const text = 'Date,Description,Amount\n12/05/2026,Coffee,-4.50\n12/24/2026,Rent,"-1,250.00"';
    expect(read(text).entries).toEqual([
      ["2026-12-05", -450, "Coffee"],
      ["2026-12-24", -125000, "Rent"],
    ]);
  });

  it("sıfır tutarı ve çok ileri tarihi atlar, uzun açıklamayı kısaltır", () => {
    const text = `Tarih;Açıklama;Tutar\n24.12.2026;Sıfır;0,00\n24.12.2099;İleri;5,00\n24.12.2026;${"a".repeat(300)};5,00`;
    const { entries, skippedLines } = read(text);
    expect(skippedLines).toEqual([2, 3]);
    expect(entries[0][2]).toHaveLength(200);
  });

  it("tablo olmayan metinde işlem bulmaz", () => {
    expect(read("merhaba dünya").entries).toEqual([]);
    expect(read("").entries).toEqual([]);
  });
});
