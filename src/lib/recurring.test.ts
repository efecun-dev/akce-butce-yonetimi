import { beforeEach, describe, expect, it } from "vitest";
import { setupTestDb } from "@/test/db";
import { listAccounts } from "./accounts";
import { addDays, addMonths, todayKey } from "./calendar";
import { listCategories } from "./categories";
import { getDb } from "./db";
import type { RecurrenceInput } from "./recurrence";
import {
  addDueTransactions,
  createRecurring,
  deleteRecurring,
  listRecurring,
  setRecurringPaused,
  updateRecurring,
} from "./recurring";
import type { EntryInput } from "./transaction-schema";

setupTestDb();

const today = todayKey();
let ws: { id: string; userId: string; bank: string; rent: string };

beforeEach(async () => {
  const db = getDb();
  const user = await db.user.create({
    data: { name: "Deneme", email: `${crypto.randomUUID()}@ornek.com` },
  });
  const { id } = await db.workspace.create({ data: { name: "Test", type: "FAMILY" } });
  const bank = await db.financeAccount.create({
    data: { workspaceId: id, name: "Vadesiz", type: "BANK" },
  });
  const rent = await db.category.create({
    data: { workspaceId: id, name: "Kira", kind: "EXPENSE" },
  });
  ws = { id, userId: user.id, bank: bank.id, rent: rent.id };
});

type Rule = { date?: string; amount?: number; accountId?: string } & Partial<RecurrenceInput>;
const input = ({ date = today, amount = 1000, accountId = ws.bank }: Rule): EntryInput => ({
  type: "EXPENSE",
  amount,
  date,
  accountId,
  categoryId: ws.rent,
  note: null,
});
const repeat = ({ frequency = "WEEKLY", endDate = null }: Rule): RecurrenceInput => ({
  frequency,
  endDate,
});
const create = (rule: Rule = {}) => createRecurring(ws.id, ws.userId, input(rule), repeat(rule));
const update = (id: string, rule: Rule) => updateRecurring(ws.id, id, input(rule), repeat(rule));
const days = async () =>
  (
    await getDb().transaction.findMany({
      where: { workspaceId: ws.id },
      orderBy: { date: "asc" },
    })
  ).map((t) => t.date.toISOString().slice(0, 10));
const onlyRule = async () => (await listRecurring(ws.id))[0];

describe("createRecurring", () => {
  it("bugüne kadarki günleri hemen ekler, sıradakini bekletir", async () => {
    expect(await create({ date: addDays(today, -14) })).toEqual({ ok: true });
    expect(await days()).toEqual([addDays(today, -14), addDays(today, -7), today]);
    expect(await onlyRule()).toMatchObject({ date: addDays(today, 7), status: "active" });
    const added = await getDb().transaction.findFirstOrThrow({ where: { workspaceId: ws.id } });
    expect(added).toMatchObject({ createdById: ws.userId, categoryId: ws.rent });
    expect(added.recurringId).toBe((await onlyRule()).id);
  });

  it("ileri tarihte başlayan henüz işlem eklemez", async () => {
    await create({ date: addDays(today, 1) });
    expect(await days()).toEqual([]);
  });

  it("çok eski başlangıcı, ters bitişi ve geçersiz hesabı kabul etmez", async () => {
    const field = async (rule: Rule) => {
      const result = await create(rule);
      return result.ok ? null : Object.keys(result.errors);
    };
    expect(await field({ date: addDays(addMonths(today, -12), -1) })).toEqual(["date"]);
    expect(await field({ endDate: addDays(today, -1) })).toEqual(["endDate"]);
    expect(await field({ accountId: "yok" })).toEqual(["accountId"]);
    expect(await listRecurring(ws.id)).toEqual([]);
  });
});

describe("addDueTransactions", () => {
  it("aynı anda iki kez çalışsa da günü bir kez ekler", async () => {
    await create({ date: addDays(today, 1) });
    const later = addDays(today, 8);
    await Promise.all([addDueTransactions(ws.id, later), addDueTransactions(ws.id, later)]);
    await addDueTransactions(ws.id, later);
    expect(await days()).toEqual([addDays(today, 1), later]);
  });

  it("silinen işlemi yeniden eklemez", async () => {
    await create();
    await getDb().transaction.deleteMany({ where: { workspaceId: ws.id } });
    await addDueTransactions(ws.id);
    expect(await days()).toEqual([]);
  });

  it("duraklatılmışken geçen günleri sonradan eklemez", async () => {
    await create();
    const { id } = await onlyRule();
    expect(await setRecurringPaused(ws.id, id, true)).toBe(true);
    await addDueTransactions(ws.id, addDays(today, 20));
    expect((await onlyRule()).status).toBe("paused");
    await setRecurringPaused(ws.id, id, false);
    await addDueTransactions(ws.id, addDays(today, 21));
    expect(await days()).toEqual([today, addDays(today, 21)]);
  });

  it("arşivdeki hesaba işlem eklemez", async () => {
    await create();
    await getDb().financeAccount.update({ where: { id: ws.bank }, data: { isArchived: true } });
    await addDueTransactions(ws.id, addDays(today, 7));
    expect(await days()).toEqual([today]);
    expect((await onlyRule()).status).toBe("blocked");
  });

  it("bitiş gününden sonra durur", async () => {
    await create({ endDate: addDays(today, 7) });
    await addDueTransactions(ws.id, addDays(today, 30));
    expect(await days()).toEqual([today, addDays(today, 7)]);
    expect((await onlyRule()).status).toBe("ended");
  });
});

describe("updateRecurring", () => {
  it("yalnızca sonraki işlemleri değiştirir", async () => {
    await create();
    const { id, date } = await onlyRule();
    expect(await update(id, { date, amount: 2000 })).toEqual({ ok: true });
    await addDueTransactions(ws.id, date);
    const rows = await getDb().transaction.findMany({
      where: { workspaceId: ws.id },
      orderBy: { date: "asc" },
    });
    expect(rows.map((t) => t.amount.toFixed(2))).toEqual(["10.00", "20.00"]);
  });

  it("gün değişmezse ayın 31'i korunur", async () => {
    const rule = await getDb().recurringTransaction.create({
      data: {
        workspaceId: ws.id,
        type: "EXPENSE",
        amount: "10",
        accountId: ws.bank,
        categoryId: ws.rent,
        frequency: "MONTHLY",
        startDate: new Date("2098-01-31"),
        nextDate: new Date("2098-02-28"),
      },
    });
    await update(rule.id, { date: "2098-02-28", frequency: "MONTHLY", amount: 5000 });
    await addDueTransactions(ws.id, "2098-02-28");
    expect((await onlyRule()).date).toBe("2098-03-31");
  });

  it("geçmiş tarihe alınamaz, başka alanın tekrarına dokunmaz", async () => {
    await create();
    const { id } = await onlyRule();
    expect(await update(id, { date: addDays(today, -1) })).toMatchObject({
      ok: false,
      errors: { date: expect.any(String) },
    });
    expect(await updateRecurring("baska", id, input({}), repeat({}))).toMatchObject({
      ok: false,
      errors: { form: expect.any(String) },
    });
    expect(await setRecurringPaused("baska", id, true)).toBe(false);
    await deleteRecurring("baska", id);
    expect(await listRecurring(ws.id)).toHaveLength(1);
  });
});

describe("listRecurring", () => {
  it("süreni başa alır; duraklatılanı, arşivde kalanı ve biteni ayırt eder", async () => {
    const byAmount = async () =>
      (await listRecurring(ws.id)).map((rule) => [rule.amount, rule.status]);
    const cash = await getDb().financeAccount.create({
      data: { workspaceId: ws.id, name: "Nakit", type: "CASH" },
    });
    await create({ amount: 100, endDate: today });
    await create({ amount: 200, accountId: cash.id, date: addDays(today, 1) });
    await create({ amount: 300, date: addDays(today, 2) });
    await create({ amount: 400, date: addDays(today, 3) });
    const paused = (await listRecurring(ws.id)).find((rule) => rule.amount === "3.00")!;
    expect(await setRecurringPaused(ws.id, paused.id, true)).toBe(true);
    await getDb().financeAccount.update({ where: { id: cash.id }, data: { isArchived: true } });

    expect(await byAmount()).toEqual([
      ["4.00", "active"],
      ["2.00", "blocked"],
      ["3.00", "paused"],
      ["1.00", "ended"],
    ]);
  });
});

describe("silme", () => {
  it("tekrar silinince eklediği işlemler kalır", async () => {
    await create();
    await deleteRecurring(ws.id, (await onlyRule()).id);
    expect(await listRecurring(ws.id)).toEqual([]);
    expect(await days()).toEqual([today]);
  });

  it("tekrarı olan hesap ve kategori silinebilir görünmez", async () => {
    await create({ date: addDays(today, 5) });
    expect((await listAccounts(ws.id)).accounts[0].hasTransactions).toBe(true);
    expect((await listCategories(ws.id)).expense[0].canDelete).toBe(false);
  });
});
