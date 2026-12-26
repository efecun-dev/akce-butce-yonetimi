import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberRole } from "@/generated/prisma/client";
import { budgetStatus } from "@/lib/budget-status";
import { countCopyableBudgets, listBudgets } from "@/lib/budgets";
import { getDb } from "@/lib/db";
import { chartEndMonth, currentMonth, isMonthKey, parseMonth, shiftMonth } from "@/lib/month";
import { setupTestDb } from "@/test/db";
import { cacheMock, request } from "@/test/request";
import { clearBudget, copyBudgets, saveBudget } from "./budgets";

vi.mock("next/cache", async () => (await import("@/test/request")).cacheMock);
vi.mock("next/headers", async () => (await import("@/test/request")).headersMock);
vi.mock("@/lib/session", async () => (await import("@/test/request")).sessionMock);

setupTestDb();

const month = currentMonth();
let ws: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  const user = await getDb().user.create({
    data: { name: "Deneme", email: `${crypto.randomUUID()}@ornek.com` },
  });
  ws = await createWorkspace(user.id);
  request.userId = user.id;
  request.workspaceId = ws.id;
  cacheMock.refresh.mockClear();
});

async function createWorkspace(userId: string) {
  const db = getDb();
  const { id } = await db.workspace.create({ data: { name: "Test", type: "FAMILY" } });
  await db.membership.create({ data: { workspaceId: id, userId, role: "ADMIN" } });
  let sortOrder = 0;
  const category = async (name: string, kind: "EXPENSE" | "INCOME", parentId?: string) =>
    (
      await db.category.create({
        data: { workspaceId: id, name, kind, parentId, sortOrder: sortOrder++ },
      })
    ).id;
  const bills = await category("Faturalar", "EXPENSE");
  return {
    id,
    bills,
    power: await category("Elektrik", "EXPENSE", bills),
    food: await category("Market", "EXPENSE"),
    salary: await category("Maaş", "INCOME"),
  };
}

const save = (categoryId: string, amount: string, inMonth = month, threshold = "80") => {
  const data = new FormData();
  data.set("categoryId", categoryId);
  data.set("month", inMonth);
  data.set("amount", amount);
  data.set("alertThreshold", threshold);
  return saveBudget({}, data);
};
/** [ad, tutar] */
const budgeted = async (inMonth = month, workspaceId = ws.id) =>
  (await listBudgets(workspaceId, inMonth)).budgeted.map((row) => [row.name, row.amount]);
const archive = (id: string) =>
  getDb().category.update({ where: { id }, data: { isArchived: true } });
const setRole = (role: MemberRole) =>
  getDb().membership.updateMany({ where: { workspaceId: ws.id }, data: { role } });

describe("saveBudget", () => {
  it("limiti yazar, ikinci kez kaydedince değiştirir", async () => {
    expect(await save(ws.food, "14.000")).toEqual({ ok: true });
    expect(await save(ws.food, "12.500,50")).toEqual({ ok: true });
    expect(await budgeted()).toEqual([["Market", "12500.50"]]);
    expect(cacheMock.refresh).toHaveBeenCalledTimes(2);
  });

  it("her ayın limiti ayrıdır", async () => {
    await save(ws.food, "100");
    await save(ws.food, "200", shiftMonth(month, 1));
    expect(await budgeted()).toEqual([["Market", "100.00"]]);
    expect(await budgeted(shiftMonth(month, 1))).toEqual([["Market", "200.00"]]);
    expect(await budgeted(shiftMonth(month, -1))).toEqual([]);
  });

  it("geçersiz tutarı, ayı ve kategoriyi reddeder", async () => {
    for (const amount of ["", "abc", "0", "-5"]) {
      expect(await save(ws.food, amount)).toHaveProperty("errors.amount", expect.any(String));
    }
    expect(await save(ws.food, "5", "2026-13")).toHaveProperty("errors.form");
    expect(await save(ws.food, "5", "2099-01")).toHaveProperty("errors.form");
    expect(await save(ws.salary, "5")).toHaveProperty("errors.form");
    expect(await save("yok", "5")).toHaveProperty("errors.form");
    expect(await budgeted()).toEqual([]);
  });

  it("arşivdeki kategoriye yeni limit konmaz, eskisi değiştirilebilir", async () => {
    await save(ws.food, "100");
    await archive(ws.food);
    await archive(ws.bills);
    expect(await save(ws.food, "150")).toEqual({ ok: true });
    expect(await save(ws.food, "150", shiftMonth(month, 1))).toHaveProperty("errors.form");
    expect(await save(ws.power, "10")).toHaveProperty("errors.form");
    const { budgeted: rows, unbudgeted } = await listBudgets(ws.id, month);
    expect(rows).toMatchObject([{ name: "Market", amount: "150.00", isArchived: true }]);
    expect(unbudgeted).toEqual([]);
  });
});

describe("listBudgets", () => {
  it("alt kategorinin limitini, üstünün limiti varsa toplama katmaz", async () => {
    await save(ws.power, "300");
    await save(ws.food, "1.000");
    expect(await listBudgets(ws.id, month)).toMatchObject({
      total: "1300.00",
      budgeted: [{ name: "Elektrik", parentName: "Faturalar", isNested: false }, {}],
      unbudgeted: [{ name: "Faturalar", isNested: false }],
    });
    await save(ws.bills, "500");
    expect(await listBudgets(ws.id, month)).toMatchObject({
      total: "1500.00",
      budgeted: [
        { name: "Faturalar", isNested: false },
        { name: "Elektrik", isNested: true },
        { name: "Market", isNested: false },
      ],
      unbudgeted: [],
    });
  });
});

describe("harcanan", () => {
  it("ayın ilk ve son gününü, alt kategoriyi ve ileri tarihi sayar; başkasını saymaz", async () => {
    const db = getDb();
    const bank = await db.financeAccount.create({
      data: { workspaceId: ws.id, name: "Vadesiz", type: "BANK" },
    });
    const card = await db.financeAccount.create({
      data: { workspaceId: ws.id, name: "Kart", type: "CREDIT_CARD" },
    });
    const spend = (categoryId: string, amount: string, date: string) => ({
      workspaceId: ws.id,
      accountId: bank.id,
      type: "EXPENSE" as const,
      categoryId,
      amount,
      date: new Date(date),
    });
    await db.transaction.createMany({
      data: [
        spend(ws.bills, "100.10", "2026-02-01"),
        spend(ws.power, "200.20", "2026-02-28"),
        spend(ws.food, "50", "2026-02-10"),
        spend(ws.food, "999", "2026-01-31"),
        spend(ws.food, "999", "2026-03-01"),
        { ...spend(ws.salary, "999", "2026-02-10"), type: "INCOME" },
        {
          ...spend(ws.food, "999", "2026-02-10"),
          type: "TRANSFER",
          categoryId: null,
          toAccountId: card.id,
        },
      ],
    });
    // Arşivlenen alt kategorinin harcaması üstünde kalır
    await archive(ws.power);
    await save(ws.bills, "250", "2026-02");
    expect(await listBudgets(ws.id, "2026-02")).toMatchObject({
      total: "250.00",
      totalSpent: "300.30",
      budgeted: [{ name: "Faturalar", spent: "300.30" }],
      unbudgeted: [{ name: "Market", spent: "50.00" }],
    });
  });

  it("iç içe limitin harcaması toplama iki kez girmez", async () => {
    const db = getDb();
    const bank = await db.financeAccount.create({
      data: { workspaceId: ws.id, name: "Vadesiz", type: "BANK" },
    });
    await db.transaction.create({
      data: {
        workspaceId: ws.id,
        accountId: bank.id,
        type: "EXPENSE",
        categoryId: ws.power,
        amount: "80",
        date: new Date("2026-02-10"),
      },
    });
    await save(ws.power, "100", "2026-02");
    expect(await listBudgets(ws.id, "2026-02")).toMatchObject({ totalSpent: "80.00" });
    await save(ws.bills, "500", "2026-02");
    expect(await listBudgets(ws.id, "2026-02")).toMatchObject({
      total: "500.00",
      totalSpent: "80.00",
      budgeted: [{ spent: "80.00" }, { spent: "80.00", isNested: true }],
    });
  });
});

describe("uyarı", () => {
  it("eşiğe ulaşınca yaklaşıldı, geçince aşıldı der; 100 yalnızca aşılınca", () => {
    expect(budgetStatus(7999, 10000, 80)).toBe("ok");
    expect(budgetStatus(8000, 10000, 80)).toBe("near");
    expect(budgetStatus(10000, 10000, 80)).toBe("near");
    expect(budgetStatus(10001, 10000, 80)).toBe("over");
    expect(budgetStatus(10000, 10000, 100)).toBe("ok");
    expect(budgetStatus(10001, 10000, 100)).toBe("over");
  });

  it("eşik kategoriye göre kaydedilir, listede olmayan değer reddedilir", async () => {
    await save(ws.food, "100", month, "50");
    expect(await listBudgets(ws.id, month)).toMatchObject({
      budgeted: [{ alertThreshold: 50, status: "ok" }],
    });
    for (const bad of ["", "0", "101", "55", "abc"]) {
      expect(await save(ws.food, "100", month, bad)).toHaveProperty(
        "errors.alertThreshold",
        expect.any(String),
      );
    }
  });
});

describe("clearBudget", () => {
  it("yalnızca o ayın limitini kaldırır", async () => {
    await save(ws.food, "100");
    await save(ws.food, "200", shiftMonth(month, 1));
    expect(await clearBudget(ws.food, month)).toEqual({ ok: true });
    expect(await budgeted()).toEqual([]);
    expect(await budgeted(shiftMonth(month, 1))).toHaveLength(1);
    expect(await clearBudget(ws.food, "bozuk")).toMatchObject({ ok: false });
  });
});

describe("copyBudgets", () => {
  const previous = shiftMonth(month, -1);

  it("önceki ayın limitlerini eşikleriyle kopyalar, bu ay konmuş olana dokunmaz", async () => {
    await save(ws.food, "100", previous, "50");
    await save(ws.bills, "500", previous);
    await save(ws.bills, "750");
    // Daha eski aylar karışmaz
    await save(ws.power, "9", shiftMonth(month, -2));
    expect(await countCopyableBudgets(ws.id, month)).toBe(1);
    cacheMock.refresh.mockClear();

    expect(await copyBudgets(month)).toEqual({ ok: true, count: 1 });
    expect(cacheMock.refresh).toHaveBeenCalledOnce();
    expect((await listBudgets(ws.id, month)).budgeted).toMatchObject([
      { name: "Faturalar", amount: "750.00", alertThreshold: 80 },
      { name: "Market", amount: "100.00", alertThreshold: 50 },
    ]);
    expect(await budgeted(previous)).toHaveLength(2);
    expect(await countCopyableBudgets(ws.id, month)).toBe(0);
    expect(await copyBudgets(month)).toEqual({ ok: true, count: 0 });
  });

  it("aynı anda iki kez istenince çift kayıt olmaz", async () => {
    await save(ws.food, "100", previous);
    const results = await Promise.all([copyBudgets(month), copyBudgets(month)]);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(await budgeted()).toEqual([["Market", "100.00"]]);
  });

  it("arşivdeki kategoriyi ve arşivdeki üstün altını kopyalamaz", async () => {
    await save(ws.food, "100", previous);
    await save(ws.power, "100", previous);
    await archive(ws.food);
    await archive(ws.bills);
    expect(await countCopyableBudgets(ws.id, month)).toBe(0);
    expect(await copyBudgets(month)).toEqual({ ok: true, count: 0 });
    expect(await budgeted()).toEqual([]);
  });

  it("yılbaşında aralıktan ocağa kopyalar; bozuk ayı reddeder", async () => {
    await save(ws.food, "100", "2025-12");
    expect(await copyBudgets("2026-01")).toEqual({ ok: true, count: 1 });
    expect(await budgeted("2026-01")).toEqual([["Market", "100.00"]]);
    expect(await copyBudgets("2026-13")).toMatchObject({ ok: false });
  });

  it("öbür alanın limitlerini görmez", async () => {
    await save(ws.food, "100", previous);
    const other = await createWorkspace(request.userId!);
    request.workspaceId = other.id;
    expect(await countCopyableBudgets(other.id, month)).toBe(0);
    expect(await copyBudgets(month)).toEqual({ ok: true, count: 0 });
    expect(await budgeted(month, ws.id)).toEqual([]);
  });
});

describe("yetki", () => {
  it.each(["MEMBER", "VIEWER"] as const)("%s limitleri değiştiremez", async (role) => {
    await save(ws.food, "100");
    await save(ws.power, "5", shiftMonth(month, -1));
    await setRole(role);
    expect(await copyBudgets(month)).toMatchObject({ ok: false });
    expect(await save(ws.food, "200")).toHaveProperty("errors.form");
    expect(await clearBudget(ws.food, month)).toMatchObject({ ok: false });
    expect(await budgeted()).toEqual([["Market", "100.00"]]);
  });

  it("öbür alanın limitine dokunulamaz", async () => {
    await save(ws.food, "100");
    request.workspaceId = (await createWorkspace(request.userId!)).id;
    expect(await save(ws.food, "200")).toHaveProperty("errors.form");
    await clearBudget(ws.food, month);
    expect(await budgeted()).toEqual([["Market", "100.00"]]);
  });
});

describe("grafik aralığı", () => {
  it("son altı ay içinde gezerken yerinde kalır, dışına çıkınca seçilen ayda biter", () => {
    expect(chartEndMonth(month, 6)).toBe(month);
    expect(chartEndMonth(shiftMonth(month, -5), 6)).toBe(month);
    expect(chartEndMonth(shiftMonth(month, -6), 6)).toBe(shiftMonth(month, -6));
    expect(chartEndMonth(shiftMonth(month, 1), 6)).toBe(shiftMonth(month, 1));
  });
});

describe("ay adresi", () => {
  it("geçerli ayı okur, bozuk ya da çok uzak ayda bu aya döner", () => {
    expect(parseMonth("2026-01")).toBe("2026-01");
    expect(parseMonth(["2026-01", "2026-02"])).toBe("2026-01");
    for (const bad of [undefined, "", "2026-1", "2026-13", "1999-12", "2099-01"]) {
      expect(parseMonth(bad)).toBe(month);
    }
    expect(isMonthKey(shiftMonth(month, 12))).toBe(true);
    expect(isMonthKey(shiftMonth(month, 13))).toBe(false);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });
});
