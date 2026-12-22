import { beforeEach, describe, expect, it } from "vitest";
import type { AccountType } from "@/generated/prisma/client";
import { setupTestDb } from "@/test/db";
import { listAccounts } from "./accounts";
import { getDb } from "./db";

setupTestDb();

/** Her test kendi alanında çalışır; önceki testin kayıtları karışmaz */
let ws: Awaited<ReturnType<typeof createWorkspace>>;
beforeEach(async () => {
  ws = await createWorkspace();
});

async function createWorkspace() {
  const db = getDb();
  const { id: workspaceId } = await db.workspace.create({
    data: { name: "Test alanı", type: "FAMILY" },
  });
  const [income, expense] = await db.category.createManyAndReturn({
    data: [
      { workspaceId, name: "Maaş", kind: "INCOME" },
      { workspaceId, name: "Market", kind: "EXPENSE" },
    ],
  });
  const base = (amount: string, date: string) => ({ workspaceId, amount, date: new Date(date) });

  return {
    id: workspaceId,
    async account(name: string, openingBalance = "0", type: AccountType = "BANK") {
      const data = { workspaceId, name, openingBalance, type };
      return (await db.financeAccount.create({ data })).id;
    },
    earn: (accountId: string, amount: string, date = "2026-12-01") =>
      db.transaction.create({
        data: { ...base(amount, date), type: "INCOME", accountId, categoryId: income.id },
      }),
    spend: (accountId: string, amount: string, date = "2026-12-01") =>
      db.transaction.create({
        data: { ...base(amount, date), type: "EXPENSE", accountId, categoryId: expense.id },
      }),
    transfer: (accountId: string, toAccountId: string, amount: string, date = "2026-12-01") =>
      db.transaction.create({
        data: { ...base(amount, date), type: "TRANSFER", accountId, toAccountId },
      }),
  };
}

/** { "Vadesiz": "1500.00", … } */
async function balances(workspaceId = ws.id) {
  const { accounts } = await listAccounts(workspaceId);
  return Object.fromEntries(accounts.map((a) => [a.name, a.balance]));
}
const totals = async () => (await listAccounts(ws.id)).totals;

describe("listAccounts bakiyeleri", () => {
  it("hesap yoksa toplamlar sıfırdır", async () => {
    expect(await listAccounts(ws.id)).toEqual({
      accounts: [],
      totals: { assets: "0.00", debts: "0.00", net: "0.00" },
    });
  });

  it("işlemi olmayan hesapta açılış bakiyesini gösterir", async () => {
    await ws.account("Vadesiz", "24500.50");
    await ws.account("Boş");
    expect(await balances()).toEqual({ Vadesiz: "24500.50", Boş: "0.00" });
  });

  it("geliri ekler, gideri düşer; bakiye eksiye inebilir", async () => {
    const bank = await ws.account("Vadesiz", "1000");
    await ws.earn(bank, "500.25");
    await ws.spend(bank, "200");
    expect(await balances()).toEqual({ Vadesiz: "1300.25" });

    await ws.spend(bank, "1500.26");
    expect(await balances()).toEqual({ Vadesiz: "-200.01" });
    expect(await totals()).toEqual({ assets: "0.00", debts: "200.01", net: "-200.01" });
  });

  it("transfer iki hesabı da değiştirir, net durumu değiştirmez", async () => {
    const bank = await ws.account("Vadesiz", "1000");
    const savings = await ws.account("Birikim", "200", "SAVINGS");
    const before = await totals();
    await ws.transfer(bank, savings, "300");
    await ws.transfer(savings, bank, "50.75");

    expect(await balances()).toEqual({ Vadesiz: "750.75", Birikim: "449.25" });
    expect(await totals()).toEqual(before);
  });

  it("kredi kartında harcama borcu artırır, ödeme azaltır, fazla ödeme varlık olur", async () => {
    const bank = await ws.account("Vadesiz", "10000");
    const card = await ws.account("Kart", "-3000", "CREDIT_CARD");
    await ws.spend(card, "1250.50");
    expect(await totals()).toEqual({ assets: "10000.00", debts: "4250.50", net: "5749.50" });

    // Kart ödemesi transferdir: borç kapanır ama gider ikinci kez sayılmaz
    await ws.transfer(bank, card, "4250.50");
    expect(await balances()).toEqual({ Vadesiz: "5749.50", Kart: "0.00" });
    expect(await totals()).toEqual({ assets: "5749.50", debts: "0.00", net: "5749.50" });

    await ws.transfer(bank, card, "100");
    expect(await balances()).toEqual({ Vadesiz: "5649.50", Kart: "100.00" });
  });

  it("geçmiş ve ileri tarihli bütün işlemleri sayar", async () => {
    const bank = await ws.account("Vadesiz", "100");
    await ws.earn(bank, "10", "2019-01-01");
    await ws.spend(bank, "3", "2035-12-31");
    expect(await balances()).toEqual({ Vadesiz: "107.00" });
  });

  it("arşivdeki hesabın bakiyesi durur ama toplamlara katılmaz", async () => {
    const bank = await ws.account("Vadesiz", "1000");
    const old = await ws.account("Eski hesap", "400");
    await ws.transfer(old, bank, "150");
    await getDb().financeAccount.update({ where: { id: old }, data: { isArchived: true } });

    expect(await balances()).toEqual({ Vadesiz: "1150.00", "Eski hesap": "250.00" });
    expect(await totals()).toEqual({ assets: "1150.00", debts: "0.00", net: "1150.00" });
  });

  it("başka alanın hesaplarını ve işlemlerini karıştırmaz", async () => {
    const mine = await ws.account("Vadesiz", "100");
    await ws.earn(mine, "1");
    const other = await createWorkspace();
    const theirs = await other.account("Şirket hesabı", "9000");
    await other.spend(theirs, "500");

    expect(await balances()).toEqual({ Vadesiz: "101.00" });
    expect(await balances(other.id)).toEqual({ "Şirket hesabı": "8500.00" });
  });

  it("yalnızca transfer alan hesap da işlemi var sayılır, silinemez", async () => {
    const bank = await ws.account("Vadesiz", "100");
    const savings = await ws.account("Birikim");
    await ws.account("Kullanılmamış");
    await ws.transfer(bank, savings, "10");

    const { accounts } = await listAccounts(ws.id);
    expect(accounts.map((a) => [a.name, a.hasTransactions])).toEqual([
      ["Vadesiz", true],
      ["Birikim", true],
      ["Kullanılmamış", false],
    ]);
  });

  it("çok sayıda küçük tutarda ve en büyük tutarda kuruş kaybetmez", async () => {
    const cash = await ws.account("Nakit", "0.10", "CASH");
    await ws.account("Dev", "999999999999.99");
    const { categoryId } = await ws.earn(cash, "0.10");
    await getDb().transaction.createMany({
      data: Array.from({ length: 998 }, () => ({
        workspaceId: ws.id,
        type: "INCOME" as const,
        amount: "0.10",
        date: new Date("2026-12-01"),
        accountId: cash,
        categoryId,
      })),
    });
    expect(await balances()).toEqual({ Nakit: "100.00", Dev: "999999999999.99" });
    expect((await totals()).assets).toBe("1000000000099.99");
  });

  it("karışık işlemlerde kayıtları tek tek toplamakla aynı sonucu verir", async () => {
    // Sabit tohumlu sayı üreteci: test her çalıştığında aynı işlemleri dener
    let seed = 42;
    const next = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    const names = ["Vadesiz", "Nakit", "Kart", "Birikim"];
    const opening = [1_000_000, 25_050, -310_099, 0];
    const kurusText = (k: number) => (k / 100).toFixed(2);
    const ids = [];
    for (const [i, name] of names.entries())
      ids.push(await ws.account(name, kurusText(opening[i])));

    const expected = [...opening];
    for (let i = 0; i < 200; i++) {
      const from = next(4);
      const amount = 1 + next(500_000);
      const kind = next(3);
      if (kind === 0) {
        await ws.earn(ids[from], kurusText(amount));
        expected[from] += amount;
      } else if (kind === 1) {
        await ws.spend(ids[from], kurusText(amount));
        expected[from] -= amount;
      } else {
        const to = (from + 1 + next(3)) % 4;
        await ws.transfer(ids[from], ids[to], kurusText(amount));
        expected[from] -= amount;
        expected[to] += amount;
      }
    }

    expect(await balances()).toEqual(
      Object.fromEntries(names.map((name, i) => [name, kurusText(expected[i])])),
    );
    expect((await totals()).net).toBe(kurusText(expected.reduce((a, b) => a + b)));
  });
});

describe("bakiyeyi bozacak kayıtlar", () => {
  it("veritabanı sıfır, eksi ve hedefi hatalı işlemi kabul etmez", async () => {
    const bank = await ws.account("Vadesiz", "100");
    await expect(ws.spend(bank, "0")).rejects.toThrow("transactions_amount_positive");
    await expect(ws.earn(bank, "-5")).rejects.toThrow("transactions_amount_positive");
    await expect(ws.transfer(bank, bank, "5")).rejects.toThrow("transactions_type_fields");
    expect(await balances()).toEqual({ Vadesiz: "100.00" });
  });

  it("işlemi olan hesap silinemez", async () => {
    const bank = await ws.account("Vadesiz", "100");
    const savings = await ws.account("Birikim");
    await ws.transfer(bank, savings, "10");
    const remove = (id: string) => getDb().financeAccount.delete({ where: { id } });
    await expect(remove(bank)).rejects.toThrow();
    await expect(remove(savings)).rejects.toThrow();
    expect(await balances()).toEqual({ Vadesiz: "90.00", Birikim: "10.00" });
  });
});
