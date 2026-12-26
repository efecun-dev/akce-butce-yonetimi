import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberRole } from "@/generated/prisma/client";
import { listBudgets } from "@/lib/budgets";
import { getDb } from "@/lib/db";
import { currentMonth, isMonthKey, parseMonth, shiftMonth } from "@/lib/month";
import { setupTestDb } from "@/test/db";
import { cacheMock, request } from "@/test/request";
import { clearBudget, saveBudget } from "./budgets";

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

const save = (categoryId: string, amount: string, inMonth = month) => {
  const data = new FormData();
  data.set("categoryId", categoryId);
  data.set("month", inMonth);
  data.set("amount", amount);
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

describe("yetki", () => {
  it.each(["MEMBER", "VIEWER"] as const)("%s limitleri değiştiremez", async (role) => {
    await save(ws.food, "100");
    await setRole(role);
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
