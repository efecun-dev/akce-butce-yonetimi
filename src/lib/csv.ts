/** CSV dosyasını tabloya çevirir. Banka ekstrelerinde ayraç da harf kodlaması da bankaya göre değişir. */

export type CsvRow = {
  /** Dosyadaki satır numarası (1'den başlar); okunamayan satırı göstermek için */
  line: number;
  cells: string[];
};

const delimiters = [";", ",", "\t", "|"] as const;
type Delimiter = (typeof delimiters)[number];

/** UTF-8 değilse Türkçe Windows (1254) sayılır; Excel ve eski banka sistemleri böyle kaydeder */
export function decodeCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

/** Uzantısı .csv olsa da içi Excel, PDF ya da web sayfası olan dosyaları ayırt eder */
export function isPlainText(bytes: Uint8Array): boolean {
  const starts = (...head: number[]) => head.every((byte, i) => bytes[i] === byte);
  if (starts(0x50, 0x4b) || starts(0xd0, 0xcf) || starts(0x25, 0x50, 0x44, 0x46)) return false;
  const head = decodeCsv(bytes.subarray(0, 200)).trimStart().toLowerCase();
  return !/^<(!doctype|html|table|\?xml|meta)/.test(head);
}

/** Boş satırlar atlanır, hücrelerin başındaki ve sonundaki boşluklar silinir */
export function parseCsv(text: string): CsvRow[] {
  const separator = /^sep=(.)\r?\n/i.exec(text)?.[1];
  const declared = delimiters.find((d) => d === separator);
  if (declared) {
    // Excel'in "sep=;" satırı veri değildir ama satır numarasına sayılır
    return split(text.slice(text.indexOf("\n") + 1), declared, 2);
  }
  return split(text, detectDelimiter(text), 1);
}

/** Satırların çoğunu aynı sayıda ve en fazla sütuna bölen ayraç */
function detectDelimiter(text: string): Delimiter {
  const sample = text.slice(0, 20_000);
  let best: { delimiter: Delimiter; score: number } = { delimiter: ";", score: 0 };
  for (const delimiter of delimiters) {
    const widths = new Map<number, number>();
    for (const { cells } of split(sample, delimiter, 1)) {
      widths.set(cells.length, (widths.get(cells.length) ?? 0) + 1);
    }
    const score = Math.max(...[...widths].map(([width, rows]) => (width - 1) * rows), 0);
    if (score > best.score) best = { delimiter, score };
  }
  return best.delimiter;
}

function split(text: string, delimiter: Delimiter, firstLine: number): CsvRow[] {
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = firstLine;
  let rowLine = firstLine;

  const endCell = () => {
    cells.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (cells.some(Boolean)) rows.push({ line: rowLine, cells });
    cells = [];
    rowLine = line;
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const isBreak = char === "\n" || (char === "\r" && text[i + 1] !== "\n");
    if (isBreak) line++;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell.trim() === "") {
      // Tırnak yalnızca hücrenin başındaysa özeldir; ortadaki tırnak metnin parçasıdır
      quoted = true;
      cell = "";
    } else if (char === delimiter) endCell();
    else if (isBreak) endRow();
    else if (char !== "\r") cell += char;
  }
  endRow();
  return rows;
}
