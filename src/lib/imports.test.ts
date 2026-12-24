import { beforeEach, describe, expect, it } from "vitest";
import { setupTestDb } from "@/test/db";
import { listAccounts } from "./accounts";
import { getDb } from "./db";
import type { ImportEntry, ImportRow } from "./import-schema";
import { importEntriesSchema } from "./import-schema";
import { guessIcon, noteKey } from "./import-suggestions";
import { importEntries, reviewImport } from "./imports";

setupTestDb();

let ws: Awaited<ReturnType<typeof createWorkspace>>;
beforeEach(async () => {
  ws = await createWorkspace();
});

async function createWorkspace() {
  const db = getDb();
  const user = await db.user.create({
    data: { name: "Deneme", email: `${crypto.randomUUID()}@ornek.com` },
  });
  const { id } = await db.workspace.create({ data: { name: "Test", type: "FAMILY" } });
  const account = async (name: string, type: "BANK" | "CREDIT_CARD") =>
    (await db.financeAccount.create({ data: { workspaceId: id, name, type } })).id;
  const category = async (name: string, kind: "INCOME" | "EXPENSE", icon: string) =>
    (await db.category.create({ data: { workspaceId: id, name, kind, icon } })).id;
  return {
    id,
    userId: user.id,
    bank: await account("Vadesiz", "BANK"),
    card: await account("Kart", "CREDIT_CARD"),
    market: await category("Market", "EXPENSE", "market"),
    fun: await category("Keyif", "EXPENSE", "kahve"),
    salary: await category("Maaş", "INCOME", "maas"),
  };
}

const row = (amount: number, note: string | null = null, date = "2026-12-24"): ImportRow => ({
  date,
  amount,
  note,
});
const save = (...entries: ImportEntry[]) => importEntries(ws.id, ws.userId, ws.bank, entries);
const review = async (rows: ImportRow[], accountId = ws.bank) =>
  (await reviewImport(ws.id, ws.userId, accountId, rows)) ?? [];

describe("importEntries", () => {
  it("gider, gelir ve iki yönlü transferi doğru hesaba yazar", async () => {
    expect(
      await save(
        { ...row(-5000, "Migros"), target: `category:${ws.market}` },
        { ...row(100000), target: `category:${ws.salary}` },
        { ...row(-20000, "Kart ödemesi"), target: `account:${ws.card}` },
        { ...row(1000, "İade"), target: `account:${ws.card}` },
      ),
    ).toEqual({ ok: true, count: 4 });
    const { accounts } = await listAccounts(ws.id);
    expect(accounts.find((a) => a.id === ws.bank)?.balance).toBe("760.00");
    expect(accounts.find((a) => a.id === ws.card)?.balance).toBe("190.00");
    expect(await getDb().transaction.count({ where: { createdById: ws.userId } })).toBe(4);
  });

  it("bir satır bile geçersizse hiçbirini eklemez", async () => {
    const other = await createWorkspace();
    const good = { ...row(-5000), target: `category:${ws.market}` } as const;
    const bad: ImportEntry[] = [
      { ...row(-1), target: `category:${other.market}` },
      { ...row(-1), target: `category:${ws.salary}` },
      { ...row(-1), target: `account:${ws.bank}` },
      { ...row(-1), target: `account:${other.bank}` },
    ];
    for (const entry of bad) expect(await save(good, entry)).toMatchObject({ ok: false });
    expect(await importEntries(ws.id, ws.userId, other.bank, [good])).toMatchObject({ ok: false });
    expect(await getDb().transaction.count({ where: { workspaceId: ws.id } })).toBe(0);
  });

  it("arşivdeki hesaba eklemez", async () => {
    await getDb().financeAccount.update({ where: { id: ws.bank }, data: { isArchived: true } });
    expect(await save({ ...row(-1), target: `category:${ws.market}` })).toMatchObject({
      ok: false,
    });
    expect(await reviewImport(ws.id, ws.userId, ws.bank, [row(-1)])).toBeNull();
  });
});

describe("reviewImport", () => {
  it("kayıtlı işlemi yinelenen sayar; her kayıt yalnızca bir satırı karşılar", async () => {
    await save({ ...row(-5000, "Elle yazılmış"), target: `category:${ws.market}` });
    const result = await review([
      row(-5000, "MIGROS"),
      row(-5000, "MIGROS"),
      row(5000),
      row(-5000, null, "2026-12-23"),
    ]);
    expect(result.map((r) => r.isDuplicate)).toEqual([true, false, false, false]);
  });

  it("transferi öbür hesabın ekstresinde de tanır", async () => {
    await save({ ...row(-20000, "Kart ödemesi"), target: `account:${ws.card}` });
    const onCard = await review([row(20000), row(-20000)], ws.card);
    expect(onCard.map((r) => r.isDuplicate)).toEqual([true, false]);
  });

  it("aynı açıklamanın son kategorisini, yoksa bilinen adı önerir", async () => {
    await save(
      { ...row(-1, "MİGROS 0412", "2026-11-01"), target: `category:${ws.market}` },
      { ...row(-1, "Migros 0533", "2026-12-01"), target: `category:${ws.fun}` },
      { ...row(-1, "Kart ödemesi", "2026-12-01"), target: `account:${ws.card}` },
    );
    const targets = async () =>
      (
        await review([
          row(-9, "MIGROS 0999"),
          row(-9, "BİM A.Ş. 5521"),
          row(-9, "KART ÖDEMESİ"),
          row(9, "KART ÖDEMESİ"),
          row(9, "ARALIK MAAŞ"),
          row(-9, "Bilinmeyen"),
          row(-9, null),
        ])
      ).map((r) => r.target);
    expect(await targets()).toEqual([
      `category:${ws.fun}`,
      `category:${ws.market}`,
      `account:${ws.card}`,
      null,
      `category:${ws.salary}`,
      null,
      null,
    ]);
    // Arşivlenen kategori önerilmez
    await getDb().category.update({ where: { id: ws.fun }, data: { isArchived: true } });
    expect((await targets())[0]).toBe(`category:${ws.market}`);
  });
});

describe("öneri ve şema", () => {
  it("açıklamadaki numaraları yok sayar", () => {
    expect(noteKey("MİGROS 0412 ATAŞEHİR 24.12.2026")).toBe("migros atasehir");
    expect(noteKey("Migros - Ataşehir")).toBe("migros atasehir");
    expect(noteKey("123456")).toBe("");
  });

  it("sözcük içindeki rastlantıya kanmaz", () => {
    expect(guessIcon("EXPENSE", "KIRATHANE")).toBeNull();
    expect(guessIcon("EXPENSE", "SOKAK LEZZETLERİ")).toBeNull();
    expect(guessIcon("EXPENSE", "ŞOK-1234 KADIKÖY")).toBe("market");
    expect(guessIcon("EXPENSE", "GETİR YEMEK")).toBe("yemek");
  });

  it("bozuk hedefi, sıfır ve kesirli tutarı reddeder", () => {
    const ok = { ...row(-5), target: "category:x" };
    expect(importEntriesSchema.safeParse([ok]).success).toBe(true);
    for (const change of [{ target: "x" }, { target: "category:" }, { amount: 0 }, { amount: 1.5 }])
      expect(importEntriesSchema.safeParse([{ ...ok, ...change }]).success).toBe(false);
  });
});
