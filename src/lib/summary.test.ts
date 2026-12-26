import { beforeEach, describe, expect, it } from "vitest";
import type { AccountType, TransactionType } from "@/generated/prisma/client";
import { setupTestDb } from "@/test/db";
import { getDb } from "./db";
import { getCategorySpending, getMonthlyTotals, getMonthSummary } from "./summary";

setupTestDb();

let ws: Awaited<ReturnType<typeof createWorkspace>>;
beforeEach(async () => {
  ws = await createWorkspace();
});

async function createWorkspace() {
  const db = getDb();
  const { id: workspaceId } = await db.workspace.create({ data: { name: "Test", type: "FAMILY" } });
  const account = async (name: string, type: AccountType) =>
    (await db.financeAccount.create({ data: { workspaceId, name, type, openingBalance: "1000" } }))
      .id;
  const category = async (kind: "INCOME" | "EXPENSE") =>
    (await db.category.create({ data: { workspaceId, name: kind, kind } })).id;
  const categories = { INCOME: await category("INCOME"), EXPENSE: await category("EXPENSE") };
  const add = (
    type: TransactionType,
    amount: string,
    date: string,
    accountId: string,
    toAccountId?: string,
  ) =>
    db.transaction.create({
      data: {
        workspaceId,
        type,
        amount,
        date: new Date(date),
        accountId,
        toAccountId,
        categoryId: type === "TRANSFER" ? null : categories[type],
      },
    });
  return {
    id: workspaceId,
    bank: await account("Vadesiz", "BANK"),
    card: await account("Kart", "CREDIT_CARD"),
    savings: await account("Birikim", "SAVINGS"),
    gold: await account("Altın", "SAVINGS"),
    add,
  };
}

const december = async () => (await getMonthSummary(ws.id, "2026-12")).current;

describe("getMonthSummary", () => {
  it("işlem yoksa her şey sıfırdır", async () => {
    const empty = { income: 0, expense: 0, net: 0, saving: 0, left: 0 };
    expect(await getMonthSummary(ws.id, "2026-12")).toEqual({
      current: { month: "2026-12", ...empty },
      previous: { month: "2026-11", ...empty },
    });
  });

  it("gelir, gider, net, birikim ve kalanı kuruşu kuruşuna hesaplar", async () => {
    await ws.add("INCOME", "1000.10", "2026-12-01", ws.bank);
    await ws.add("INCOME", "0.20", "2026-12-15", ws.bank);
    await ws.add("EXPENSE", "300.15", "2026-12-10", ws.bank);
    await ws.add("EXPENSE", "0.05", "2026-12-10", ws.card);
    await ws.add("TRANSFER", "250", "2026-12-20", ws.bank, ws.savings);
    expect(await december()).toEqual({
      month: "2026-12",
      income: 100030,
      expense: 30020,
      net: 70010,
      saving: 25000,
      left: 45010,
    });
  });

  it("ayın ilk ve son gününü sayar, komşu ayları karıştırmaz", async () => {
    await ws.add("EXPENSE", "1", "2026-10-31", ws.bank);
    await ws.add("EXPENSE", "10", "2026-11-30", ws.bank);
    await ws.add("EXPENSE", "100", "2026-12-01", ws.bank);
    await ws.add("EXPENSE", "1000", "2026-12-31", ws.bank);
    await ws.add("EXPENSE", "10000", "2027-01-01", ws.bank);
    expect(await getMonthSummary(ws.id, "2026-12")).toMatchObject({
      current: { expense: 110000 },
      previous: { expense: 1000 },
    });
  });

  it("transfer gelir ya da gider sayılmaz; kart ödemesi birikim de değildir", async () => {
    await ws.add("TRANSFER", "500", "2026-12-05", ws.bank, ws.card);
    expect(await december()).toMatchObject({ income: 0, expense: 0, saving: 0, left: 0 });
  });

  it("birikimden çekilen düşülür, iki birikim hesabı arasındaki transfer etkilemez", async () => {
    await ws.add("TRANSFER", "100", "2026-12-05", ws.bank, ws.savings);
    await ws.add("TRANSFER", "70", "2026-12-06", ws.savings, ws.gold);
    expect(await december()).toMatchObject({ net: 0, saving: 10000, left: -10000 });
    await ws.add("TRANSFER", "130", "2026-12-07", ws.savings, ws.bank);
    expect(await december()).toMatchObject({ net: 0, saving: -3000, left: 3000 });
  });

  it("birikim hesabına yatan gelir birikime eklenir, oradan yapılan gider düşülür", async () => {
    await ws.add("INCOME", "50", "2026-12-05", ws.savings);
    await ws.add("EXPENSE", "20", "2026-12-06", ws.savings);
    expect(await december()).toMatchObject({ net: 3000, saving: 3000, left: 0 });
  });

  it("gider gelirden fazlaysa net eksidir", async () => {
    await ws.add("EXPENSE", "80.50", "2026-12-05", ws.bank);
    expect(await december()).toMatchObject({ net: -8050, left: -8050 });
  });

  it("öbür alanın işlemlerini saymaz", async () => {
    const other = await createWorkspace();
    await other.add("INCOME", "999", "2026-12-05", other.bank);
    expect(await december()).toMatchObject({ income: 0 });
  });
});

describe("getMonthlyTotals", () => {
  it("ayları eskiden yeniye, boş ayları sıfırla ve yıl dönümünü aşarak verir", async () => {
    await ws.add("INCOME", "10", "2026-11-30", ws.bank);
    await ws.add("INCOME", "20", "2027-01-31", ws.bank);
    await ws.add("INCOME", "999", "2026-10-31", ws.bank);
    const totals = await getMonthlyTotals(ws.id, "2027-01", 3);
    expect(totals.map((t) => [t.month, t.income])).toEqual([
      ["2026-11", 1000],
      ["2026-12", 0],
      ["2027-01", 2000],
    ]);
  });
});

describe("getCategorySpending", () => {
  it("alt kategoriyi üstüne katar, çoktan aza sıralar ve ayın giderine eşittir", async () => {
    const db = getDb();
    const category = async (name: string, parentId?: string, isArchived = false) =>
      (
        await db.category.create({
          data: { workspaceId: ws.id, name, kind: "EXPENSE", parentId, isArchived },
        })
      ).id;
    const bills = await category("Faturalar");
    const power = await category("Elektrik", bills, true);
    const food = await category("Market");
    const spend = async (categoryId: string, amount: string, date = "2026-12-10") => {
      const { id } = await ws.add("EXPENSE", amount, date, ws.bank);
      await db.transaction.update({ where: { id }, data: { categoryId } });
    };
    await spend(bills, "100.25");
    await spend(power, "50.50", "2026-12-31");
    await spend(food, "120", "2026-12-01");
    await spend(food, "999", "2026-11-30");
    await spend(food, "999", "2027-01-01");
    await ws.add("INCOME", "999", "2026-12-10", ws.bank);
    await ws.add("TRANSFER", "999", "2026-12-10", ws.bank, ws.card);

    const result = await getCategorySpending(ws.id, "2026-12");
    expect(result).toMatchObject([
      { id: bills, name: "Faturalar", amount: 15075 },
      { id: food, name: "Market", amount: 12000 },
    ]);
    expect(result.reduce((sum, c) => sum + c.amount, 0)).toBe((await december()).expense);
    expect(await getCategorySpending((await createWorkspace()).id, "2026-12")).toEqual([]);
  });
});
