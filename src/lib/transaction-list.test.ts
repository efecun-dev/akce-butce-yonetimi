import { beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { setupTestDb } from "@/test/db";
import { getDb } from "./db";
import { emptyFilters, type TransactionFilters } from "./transaction-filters";
import { dropUnknown, getFilterOptions, listTransactions } from "./transaction-list";

setupTestDb();

const WS = "alan";
const OTHER = "baska-alan";

beforeAll(async () => {
  const db = getDb();
  await db.workspace.createMany({
    data: [WS, OTHER].map((id) => ({ id, name: id, type: "FAMILY" as const })),
  });
  await db.financeAccount.createMany({
    data: [
      { id: "banka", workspaceId: WS, name: "Vadesiz", type: "BANK" },
      { id: "nakit", workspaceId: WS, name: "Nakit", type: "CASH" },
      { id: "eski", workspaceId: WS, name: "Eski kart", type: "CREDIT_CARD", isArchived: true },
      { id: "yabanci", workspaceId: OTHER, name: "Vadesiz", type: "BANK" },
    ],
  });
  await db.category.createMany({
    data: [
      { id: "faturalar", workspaceId: WS, name: "Faturalar", kind: "EXPENSE", isArchived: true },
      { id: "market", workspaceId: WS, name: "Market", kind: "EXPENSE" },
      { id: "maas", workspaceId: WS, name: "Maaş", kind: "INCOME" },
      { id: "yabanci-kat", workspaceId: OTHER, name: "Market", kind: "EXPENSE" },
    ],
  });
  await db.category.create({
    data: { id: "isik", workspaceId: WS, name: "Işık", kind: "EXPENSE", parentId: "faturalar" },
  });

  const add = (
    id: string,
    day: string,
    amount: string,
    rest: Partial<Prisma.TransactionUncheckedCreateInput>,
  ): Prisma.TransactionCreateManyInput => ({
    id,
    workspaceId: WS,
    type: "EXPENSE",
    amount,
    date: new Date(day),
    accountId: "banka",
    ...rest,
  });
  await db.transaction.createMany({
    data: [
      add("t1", "2026-10-31", "250.50", { categoryId: "market", note: "ŞOK 100%_indirim" }),
      add("t2", "2026-11-01", "250", { categoryId: "faturalar" }),
      add("t3", "2026-11-30", "99.90", { categoryId: "isik", accountId: "eski" }),
      add("t4", "2026-12-01", "45000", { type: "INCOME", categoryId: "maas" }),
      add("t5", "2026-12-01", "1000", { type: "TRANSFER", toAccountId: "nakit", note: "Cüzdana" }),
      add("yabanci", "2026-12-01", "250", {
        workspaceId: OTHER,
        accountId: "yabanci",
        categoryId: "yabanci-kat",
      }),
    ],
  });
});

const list = (filters: Partial<TransactionFilters> = {}, pageSize?: number) =>
  listTransactions(WS, { ...emptyFilters, ...filters }, pageSize);
const ids = async (filters: Partial<TransactionFilters>) =>
  (await list(filters)).items.map((t) => t.id).join(" ");

describe("listTransactions", () => {
  it("yalnızca alanın işlemlerini en yeniden eskiye verir, bütününü toplar", async () => {
    const result = await list();
    expect(result.items.map((t) => t.id)).toEqual(["t5", "t4", "t3", "t2", "t1"]);
    expect(result).toMatchObject({
      count: 5,
      totals: { income: 4_500_000, expense: 60_040, transfer: 100_000 },
      page: 1,
      pageCount: 1,
    });
    expect(result.items[0]).toEqual({
      id: "t5",
      type: "TRANSFER",
      amount: "1000.00",
      date: "2026-12-01",
      note: "Cüzdana",
      accountId: "banka",
      accountName: "Vadesiz",
      toAccountId: "nakit",
      toAccountName: "Nakit",
      category: null,
      isRecurring: false,
    });
    expect(result.items[2].category).toEqual({
      id: "isik",
      name: "Işık",
      icon: null,
      color: null,
    });
  });

  it("dönemin ilk ve son günü dahildir", async () => {
    const between = (from: string, to: string) => ids({ period: "ozel", from, to });
    expect(await between("2026-11-01", "2026-11-30")).toBe("t3 t2");
    expect(await between("2026-11-02", "2026-11-29")).toBe("");
  });

  it("türe ve hesaba göre süzer; transfer iki hesapta da görünür", async () => {
    expect(await ids({ type: "EXPENSE" })).toBe("t3 t2 t1");
    expect(await ids({ accountId: "nakit" })).toBe("t5");
    expect(await ids({ accountId: "banka" })).toBe("t5 t4 t2 t1");
    expect(await ids({ accountId: "banka", type: "INCOME" })).toBe("t4");
  });

  it("üst kategori alt kategorilerini de getirir", async () => {
    expect(await ids({ categoryId: "faturalar" })).toBe("t3 t2");
    expect(await ids({ categoryId: "isik" })).toBe("t3");
  });

  it("başka alanın kimlikleri sonuç vermez", async () => {
    expect(await ids({ accountId: "yabanci" })).toBe("");
    expect(await ids({ categoryId: "yabanci-kat" })).toBe("");
  });

  it("açıklama, kategori, üst kategori ve hesapta Türkçe harflere takılmadan arar", async () => {
    expect(await ids({ search: "sok" })).toBe("t1");
    expect(await ids({ search: "ISIK" })).toBe("t3");
    expect(await ids({ search: "FATURA" })).toBe("t3 t2");
    expect(await ids({ search: "eski KART" })).toBe("t3");
    expect(await ids({ search: "cuzdan" })).toBe("t5");
    expect(await ids({ search: "nakit" })).toBe("t5");
  });

  it("bütün kelimeler geçmeli, sıraları önemsiz", async () => {
    expect(await ids({ search: "  indirim   market " })).toBe("t1");
    expect(await ids({ search: "indirim maaş" })).toBe("");
  });

  it("özel karakterler joker sayılmaz", async () => {
    expect(await ids({ search: "%" })).toBe("t1");
    expect(await ids({ search: "100%_" })).toBe("t1");
    expect(await ids({ search: "' OR 1=1 --" })).toBe("");
  });

  it("tutarı arar; kuruş yazılmazsa kuruşlu tutarları da bulur", async () => {
    expect(await ids({ search: "250" })).toBe("t2 t1");
    expect(await ids({ search: "250,50" })).toBe("t1");
    expect(await ids({ search: "250,00" })).toBe("t2");
    expect(await ids({ search: "₺45.000" })).toBe("t4");
    expect(await ids({ search: "25" })).toBe("");
  });

  it("sayfalara böler; toplamlar bütün sayfaları kapsar", async () => {
    const second = await list({ page: 2 }, 2);
    expect(second.items.map((t) => t.id)).toEqual(["t3", "t2"]);
    expect(second).toMatchObject({ count: 5, page: 2, pageCount: 3 });
    expect(second.totals.income).toBe(4_500_000);
  });

  it("olmayan sayfa istenince son sayfayı verir", async () => {
    const last = await list({ page: 99 }, 2);
    expect(last).toMatchObject({ page: 3, pageCount: 3 });
    expect(last.items.map((t) => t.id)).toEqual(["t1"]);
    expect(await list({ search: "yok böyle bir şey", page: 4 })).toMatchObject({
      items: [],
      count: 0,
      page: 1,
      pageCount: 1,
    });
  });
});

describe("getFilterOptions", () => {
  it("arşivdekileri de verir; üstü arşivde olan alt kategori de arşivde sayılır", async () => {
    const { accounts, categories } = await getFilterOptions(WS);
    expect(accounts.map((a) => [a.name, a.isArchived])).toEqual([
      ["Vadesiz", false],
      ["Nakit", false],
      ["Eski kart", true],
    ]);
    expect(categories.map((c) => [c.kind, c.parentName, c.name, c.isArchived])).toEqual([
      ["EXPENSE", null, "Market", false],
      ["EXPENSE", null, "Faturalar", true],
      ["EXPENSE", "Faturalar", "Işık", true],
      ["INCOME", null, "Maaş", false],
    ]);
  });
});

describe("dropUnknown", () => {
  it("alanda olmayan hesabı ve türe uymayan kategoriyi çıkarır, geçerlileri korur", async () => {
    const options = await getFilterOptions(WS);
    const clean = (filters: Partial<TransactionFilters>) => {
      const { accountId, categoryId } = dropUnknown({ ...emptyFilters, ...filters }, options);
      return [accountId, categoryId];
    };
    expect(clean({ accountId: "yabanci", categoryId: "yabanci-kat" })).toEqual([null, null]);
    expect(clean({ accountId: "eski", categoryId: "isik" })).toEqual(["eski", "isik"]);
    expect(clean({ type: "INCOME", categoryId: "market" })).toEqual([null, null]);
    expect(clean({ type: "EXPENSE", categoryId: "market" })).toEqual([null, "market"]);
  });
});
