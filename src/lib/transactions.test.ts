import { beforeEach, describe, expect, it } from "vitest";
import { setupTestDb } from "@/test/db";
import { listAccounts } from "./accounts";
import { getDb } from "./db";
import type { EntryInput } from "./transaction-schema";
import { createEntry, deleteTransaction, getEntryFormData, updateEntry } from "./transactions";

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

/** Eklenen son işlem */
const saved = () =>
  getDb().transaction.findFirstOrThrow({
    where: { workspaceId: ws.id },
    orderBy: { createdAt: "desc" },
  });
const balance = async () => (await listAccounts(ws.id)).accounts[0].balance;

describe("updateEntry", () => {
  const update = (id: string, input?: Partial<EntryInput>) => updateEntry(ws.id, id, entry(input));

  it("bütün alanları değiştirir, bakiyeyi düzeltir; ekleyen kişi aynı kalır", async () => {
    await create({ note: "yanlış" });
    const { id } = await saved();
    expect(await balance()).toBe("749.50");

    expect(
      await update(id, {
        type: "INCOME",
        categoryId: ws.salary,
        amount: 5000,
        date: "2026-11-30",
      }),
    ).toEqual({ ok: true });
    const after = await saved();
    expect(after).toMatchObject({
      id,
      type: "INCOME",
      categoryId: ws.salary,
      note: null,
      createdById: ws.userId,
    });
    expect(after.amount.toFixed(2)).toBe("50.00");
    expect(after.date.toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(await balance()).toBe("1050.00");
  });

  it("arşivdeki kendi hesabını ve kategorisini korur, arşivdeki başkasına geçmez", async () => {
    await create();
    const { id } = await saved();
    const cash = await getDb().financeAccount.create({
      data: { workspaceId: ws.id, name: "Nakit", type: "CASH", isArchived: true },
    });
    await archive("account", ws.bank);
    await archive("category", ws.bills);

    expect(await update(id, { amount: 100 })).toEqual({ ok: true });
    expect(await update(id, { accountId: cash.id, categoryId: ws.bills })).toEqual({
      ok: false,
      errors: { accountId: expect.any(String), categoryId: expect.any(String) },
    });
    // Tür değişince eski kategori artık uygun değildir
    expect(await update(id, { type: "INCOME" })).toEqual({
      ok: false,
      errors: { categoryId: expect.any(String) },
    });
    expect((await saved()).amount.toFixed(2)).toBe("1.00");
  });

  it("başka alanın işlemine, silinmiş işleme ve transfere dokunmaz", async () => {
    const mine = ws;
    await create();
    const { id } = await saved();
    ws = await createWorkspace();
    expect(await update(id, { amount: 1 })).toEqual({
      ok: false,
      errors: { form: expect.any(String) },
    });
    ws = mine;
    expect((await saved()).amount.toFixed(2)).toBe("250.50");
    expect(await update("yok")).toMatchObject({ ok: false });

    const cash = await getDb().financeAccount.create({
      data: { workspaceId: ws.id, name: "Nakit", type: "CASH" },
    });
    const transfer = await getDb().transaction.create({
      data: {
        workspaceId: ws.id,
        type: "TRANSFER",
        amount: "10",
        date: new Date("2026-12-01"),
        accountId: ws.bank,
        toAccountId: cash.id,
      },
    });
    expect(await update(transfer.id)).toMatchObject({ ok: false });
  });
});

describe("deleteTransaction", () => {
  it("işlemi siler, bakiye geri gelir", async () => {
    await create();
    const { id } = await saved();
    expect(await deleteTransaction(ws.id, id)).toBe(true);
    expect(await balance()).toBe("1000.00");
    expect(await deleteTransaction(ws.id, id)).toBe(false);
  });

  it("başka alanın işlemini silmez", async () => {
    await create();
    const { id } = await saved();
    expect(await deleteTransaction((await createWorkspace()).id, id)).toBe(false);
    expect((await saved()).id).toBe(id);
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
