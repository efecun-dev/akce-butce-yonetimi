import { beforeEach, describe, expect, it } from "vitest";
import { setupTestDb } from "@/test/db";
import { listAccounts } from "./accounts";
import { getDb } from "./db";
import type { EntryInput } from "./transaction-schema";
import { createEntry, getEntryFormData, listRecentTransactions } from "./transactions";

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
  const bank = await db.financeAccount.create({
    data: { workspaceId: id, name: "Vadesiz", type: "BANK", openingBalance: "1000" },
  });
  const category = (name: string, kind: "INCOME" | "EXPENSE", parentId?: string) =>
    db.category.create({ data: { workspaceId: id, name, kind, parentId } });
  const bills = await category("Faturalar", "EXPENSE");
  return {
    id,
    userId: user.id,
    bank: bank.id,
    bills: bills.id,
    power: (await category("Elektrik", "EXPENSE", bills.id)).id,
    salary: (await category("Maaş", "INCOME")).id,
  };
}

const entry = (input: Partial<EntryInput> = {}): EntryInput => ({
  type: "EXPENSE",
  amount: 25050,
  date: "2026-12-24",
  accountId: ws.bank,
  categoryId: ws.power,
  note: null,
  ...input,
});
const create = (input?: Partial<EntryInput>) => createEntry(ws.id, ws.userId, entry(input));
const archive = (model: "category" | "account", id: string) =>
  model === "category"
    ? getDb().category.update({ where: { id }, data: { isArchived: true } })
    : getDb().financeAccount.update({ where: { id }, data: { isArchived: true } });

describe("createEntry", () => {
  it("gideri ve geliri kaydeder, bakiyeye yansıtır", async () => {
    expect(await create({ note: "Aralık faturası" })).toEqual({ ok: true });
    expect(await create({ type: "INCOME", amount: 100000, categoryId: ws.salary })).toEqual({
      ok: true,
    });

    const saved = await getDb().transaction.findFirstOrThrow({
      where: { workspaceId: ws.id, type: "EXPENSE" },
    });
    expect(saved).toMatchObject({ note: "Aralık faturası", createdById: ws.userId });
    expect(saved.date.toISOString()).toBe("2026-12-24T00:00:00.000Z");
    expect((await listAccounts(ws.id)).accounts[0].balance).toBe("1749.50");
  });

  it("başka alanın hesabını ve kategorisini kabul etmez", async () => {
    const other = await createWorkspace();
    expect(await create({ accountId: other.bank, categoryId: other.power })).toEqual({
      ok: false,
      errors: { accountId: expect.any(String), categoryId: expect.any(String) },
    });
    expect(await getDb().transaction.count({ where: { workspaceId: ws.id } })).toBe(0);
  });

  it("türü uymayan kategoriyi kabul etmez", async () => {
    expect(await create({ categoryId: ws.salary })).toMatchObject({ ok: false });
    expect(await create({ type: "INCOME" })).toMatchObject({ ok: false });
  });

  it("arşivdeki hesabı, kategoriyi ve üstü arşivde olan alt kategoriyi kabul etmez", async () => {
    await archive("category", ws.bills);
    expect(await create()).toEqual({ ok: false, errors: { categoryId: expect.any(String) } });
    await archive("account", ws.bank);
    expect(await create({ type: "INCOME", categoryId: ws.salary })).toEqual({
      ok: false,
      errors: { accountId: expect.any(String) },
    });
  });
});

describe("getEntryFormData", () => {
  it("alt kategoriyi üstünün ardından verir, arşivdekileri çıkarır", async () => {
    const { categories } = await getEntryFormData(ws.id, ws.userId);
    expect(categories.EXPENSE.map((c) => [c.name, c.parentName])).toEqual([
      ["Faturalar", null],
      ["Elektrik", "Faturalar"],
    ]);
    expect(categories.INCOME.map((c) => c.name)).toEqual(["Maaş"]);

    await archive("category", ws.bills);
    expect((await getEntryFormData(ws.id, ws.userId)).categories.EXPENSE).toEqual([]);
  });

  it("kişinin son kullandığı açık hesabı önerir", async () => {
    const cash = await getDb().financeAccount.create({
      data: { workspaceId: ws.id, name: "Nakit", type: "CASH" },
    });
    const suggested = async () => (await getEntryFormData(ws.id, ws.userId)).defaultAccountId;
    expect(await suggested()).toBe(ws.bank);
    await create({ accountId: cash.id });
    expect(await suggested()).toBe(cash.id);
    await archive("account", cash.id);
    expect(await suggested()).toBe(ws.bank);
  });
});

describe("listRecentTransactions", () => {
  it("en yeni günü, aynı günde son ekleneni başa alır ve sınırı uygular", async () => {
    await create({ note: "eski", date: "2026-12-01" });
    await create({ note: "bugün 1" });
    await create({ note: "bugün 2" });
    const rows = await listRecentTransactions(ws.id, 2);
    expect(rows.map((r) => r.note)).toEqual(["bugün 2", "bugün 1"]);
    expect(rows[0]).toMatchObject({
      amount: "250.50",
      date: "2026-12-24",
      accountName: "Vadesiz",
      category: { name: "Elektrik" },
    });
  });
});
