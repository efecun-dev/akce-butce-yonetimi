/**
 * Aramada Türkçe harfleri ve büyük küçük harfi eşitler: "Işık", "ışık" ve "isik" aynı sayılır.
 * Veritabanı tarafındaki karşılığı transaction-list.ts içinde aynı harf tablosunu kullanır.
 */
export const FOLD_FROM = "İIıŞşĞğÜüÖöÇçÂâÎîÛû";
export const FOLD_TO = "iiissgguuooccaaiiuu";

const table = new Map([...FOLD_FROM].map((char, index) => [char, FOLD_TO[index]]));

export function foldText(text: string): string {
  return [...text.normalize("NFC")]
    .map((char) => table.get(char) ?? char)
    .join("")
    .toLowerCase();
}
