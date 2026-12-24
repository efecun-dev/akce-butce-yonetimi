import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberRole } from "@/generated/prisma/client";
import { addDays, todayKey } from "@/lib/calendar";
import { getDb } from "@/lib/db";
import { setupTestDb } from "@/test/db";
import { cacheMock, request } from "@/test/request";
import { checkImport, saveImport } from "./imports";
import {
  addEntry,
  editEntry,
  editRecurring,
  pauseRecurring,
  removeRecurring,
  removeTransaction,
} from "./transactions";

vi.mock("next/cache", async () => (await import("@/test/request")).cacheMock);
vi.mock("next/headers", async () => (await import("@/test/request")).headersMock);
vi.mock("@/lib/session", async () => (await import("@/test/request")).sessionMock);

setupTestDb();

const today = todayKey();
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

async function createWorkspace(userId: string, role: MemberRole = "MEMBER") {
  const db = getDb();
  const { id } = await db.workspace.create({ data: { name: "Test", type: "FAMILY" } });
  await db.membership.create({ data: { workspaceId: id, userId, role } });
  const account = async (name: string) =>
    (await db.financeAccount.create({ data: { workspaceId: id, name, type: "BANK" } })).id;
  const category = await db.category.create({
    data: { workspaceId: id, name: "Market", kind: "EXPENSE" },
  });
  return { id, bank: await account("Vadesiz"), cash: await account("Nakit"), food: category.id };
}

const form = (fields: Record<string, string> = {}) => {
  const data = new FormData();
  const all = {
    type: "EXPENSE",
    amount: "1.250,50",
    date: today,
    accountId: ws.bank,
    categoryId: ws.food,
    note: "",
    ...fields,
  };
  for (const [key, value] of Object.entries(all)) data.set(key, value);
  return data;
};
const add = (fields?: Record<string, string>) => addEntry({}, form(fields));
const transactions = (workspaceId = ws.id) =>
  getDb().transaction.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } });
const rules = (workspaceId = ws.id) =>
  getDb().recurringTransaction.findMany({ where: { workspaceId } });
const setRole = (role: MemberRole) =>
  getDb().membership.updateMany({ where: { workspaceId: ws.id }, data: { role } });

const importRow = { date: today, amount: -5000, note: "Migros" };
const importEntry = () => ({ ...importRow, target: `category:${ws.food}` as const });

describe("addEntry", () => {
  it("formdaki metinleri çevirip etkin alana, giriş yapan kişi adına kaydeder", async () => {
    expect(await add({ note: "  Haftalık alışveriş " })).toEqual({ ok: true });
    const [saved] = await transactions();
    expect(saved).toMatchObject({
      type: "EXPENSE",
      note: "Haftalık alışveriş",
      createdById: request.userId,
      recurringId: null,
    });
    expect(saved.amount.toFixed(2)).toBe("1250.50");
    expect(cacheMock.refresh).toHaveBeenCalledOnce();
  });

  it("transferde kategoriyi, giderde hedef hesabı yok sayar", async () => {
    await add({ toAccountId: ws.cash });
    await add({ type: "TRANSFER", toAccountId: ws.cash });
    expect((await transactions()).map((t) => [t.type, t.categoryId, t.toAccountId])).toEqual([
      ["EXPENSE", ws.food, null],
      ["TRANSFER", null, ws.cash],
    ]);
  });

  it("hatalı alanların hepsini söyler, hiçbir şey kaydetmez", async () => {
    const result = await add({ amount: "abc", date: "2026-02-30", categoryId: "" });
    expect(result.ok).toBeUndefined();
    expect(Object.keys(result.errors ?? {}).sort()).toEqual(["amount", "categoryId", "date"]);
    expect(await addEntry({}, new FormData())).toHaveProperty("errors.type");
    expect(await transactions()).toEqual([]);
    expect(cacheMock.refresh).not.toHaveBeenCalled();
  });

  it("tekrar seçilince kuralı kurar ve günü geleni ekler", async () => {
    expect(await add({ frequency: "MONTHLY", endDate: "" })).toEqual({ ok: true });
    const [rule] = await rules();
    expect(rule).toMatchObject({ frequency: "MONTHLY", createdById: request.userId });
    expect((await transactions()).map((t) => t.recurringId)).toEqual([rule.id]);
  });

  it("işlem ve tekrar alanlarının hatalarını birlikte gösterir", async () => {
    expect(await add({ amount: "", frequency: "DAILY", endDate: "yarın" })).toEqual({
      errors: {
        amount: expect.any(String),
        frequency: expect.any(String),
        endDate: expect.any(String),
      },
    });
    expect(await add({ frequency: "WEEKLY", endDate: addDays(today, -1) })).toEqual({
      errors: { endDate: expect.any(String) },
    });
    expect(await rules()).toEqual([]);
  });

  it("veritabanı hatasında anlaşılır mesaj döner", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    // PostgreSQL metinde boş karakteri kabul etmez
    expect(await add({ note: "a\u0000b" })).toEqual({
      errors: { form: "İşlem kaydedilemedi. Biraz sonra tekrar dene." },
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe("düzenleme ve silme", () => {
  it("işlemi düzenler ve siler; düzenlerken tekrar alanına bakmaz", async () => {
    await add();
    const [{ id }] = await transactions();
    expect(await editEntry(id, {}, form({ amount: "10", frequency: "WEEKLY" }))).toEqual({
      ok: true,
    });
    expect((await transactions())[0].amount.toFixed(2)).toBe("10.00");
    expect(await rules()).toEqual([]);

    expect(await removeTransaction(id)).toEqual({ ok: true });
    expect(await transactions()).toEqual([]);
    // Başkası önce sildiyse de sonuç aynıdır
    expect(await removeTransaction(id)).toEqual({ ok: true });
    expect(await editEntry(id, {}, form())).toHaveProperty("errors.form");
  });

  it("tekrarı düzenler, duraklatır ve siler", async () => {
    await add({ frequency: "WEEKLY" });
    const [{ id }] = await rules();
    const next = addDays(today, 7);
    expect(await editRecurring(id, {}, form({ date: next, amount: "10" }))).toEqual({
      errors: { frequency: expect.any(String) },
    });
    expect(
      await editRecurring(id, {}, form({ date: next, amount: "10", frequency: "WEEKLY" })),
    ).toEqual({ ok: true });
    expect(await pauseRecurring(id, true)).toEqual({ ok: true });
    const [rule] = await rules();
    expect(rule.isPaused).toBe(true);
    expect(rule.amount.toFixed(2)).toBe("10.00");

    expect(await removeRecurring(id)).toEqual({ ok: true });
    expect(await rules()).toEqual([]);
    expect(await transactions()).toHaveLength(1);
    expect(await pauseRecurring(id, false)).toMatchObject({ ok: false });
  });
});

describe("içe aktarma", () => {
  it("satırları denetler, kaydeder; ikinci kez yinelenen sayar", async () => {
    const check = () => checkImport(ws.bank, [importRow]);
    expect(await check()).toEqual({ ok: true, rows: [{ isDuplicate: false, target: null }] });
    expect(cacheMock.refresh).not.toHaveBeenCalled();
    expect(await saveImport(ws.bank, [importEntry()])).toEqual({ ok: true, count: 1 });
    expect(cacheMock.refresh).toHaveBeenCalledOnce();
    expect(await check()).toEqual({
      ok: true,
      rows: [{ isDuplicate: true, target: `category:${ws.food}` }],
    });
  });

  it("bozuk isteği ve bilinmeyen hesabı reddeder", async () => {
    expect(await saveImport(ws.bank, [])).toMatchObject({ ok: false });
    expect(await saveImport(ws.bank, [{ ...importEntry(), amount: 0.5 }])).toMatchObject({
      ok: false,
    });
    expect(await checkImport(ws.bank, [{ ...importRow, date: "dün" }])).toMatchObject({
      ok: false,
    });
    expect(await checkImport("yok", [importRow])).toMatchObject({ ok: false });
    expect(await saveImport("yok", [importEntry()])).toMatchObject({ ok: false });
    expect(await transactions()).toEqual([]);
  });
});

describe("yetki", () => {
  it("izleyici hiçbir şeyi değiştiremez", async () => {
    await add({ frequency: "WEEKLY" });
    const [transaction] = await transactions();
    const [rule] = await rules();
    await setRole("VIEWER");

    expect(await add()).toHaveProperty("errors.form");
    expect(await editEntry(transaction.id, {}, form({ amount: "1" }))).toHaveProperty(
      "errors.form",
    );
    expect(
      await editRecurring(rule.id, {}, form({ amount: "1", frequency: "WEEKLY" })),
    ).toHaveProperty("errors.form");
    expect(await removeTransaction(transaction.id)).toMatchObject({ ok: false });
    expect(await pauseRecurring(rule.id, true)).toMatchObject({ ok: false });
    expect(await removeRecurring(rule.id)).toMatchObject({ ok: false });
    expect(await checkImport(ws.bank, [importRow])).toMatchObject({ ok: false });
    expect(await saveImport(ws.bank, [importEntry()])).toMatchObject({ ok: false });

    expect(await transactions()).toEqual([transaction]);
    expect(await rules()).toEqual([rule]);
  });

  it("aynı kişinin öbür alanındaki kayda etkin alandan dokunulamaz", async () => {
    await add({ frequency: "WEEKLY" });
    const [transaction] = await transactions();
    const [rule] = await rules();
    const other = await createWorkspace(request.userId!);
    request.workspaceId = other.id;
    const otherForm = () =>
      form({ accountId: other.bank, categoryId: other.food, frequency: "WEEKLY" });

    expect(await editEntry(transaction.id, {}, otherForm())).toHaveProperty("errors.form");
    expect(await editRecurring(rule.id, {}, otherForm())).toHaveProperty("errors.form");
    expect(await pauseRecurring(rule.id, true)).toMatchObject({ ok: false });
    await removeTransaction(transaction.id);
    await removeRecurring(rule.id);
    // Öbür alanın hesabı ve kategorisi formla gönderilse de kabul edilmez
    expect(await add()).toEqual({
      errors: { accountId: expect.any(String), categoryId: expect.any(String) },
    });

    expect(await transactions()).toEqual([transaction]);
    expect(await rules()).toEqual([rule]);
    expect(await transactions(other.id)).toEqual([]);
  });

  it("üye olunmayan alan çerezde yazsa da kendi alanına kaydeder", async () => {
    const stranger = await getDb().user.create({
      data: { name: "Yabancı", email: `${crypto.randomUUID()}@ornek.com` },
    });
    const foreign = await createWorkspace(stranger.id, "OWNER");
    request.workspaceId = foreign.id;
    expect(await add()).toEqual({ ok: true });
    expect(await transactions()).toHaveLength(1);
    expect(await transactions(foreign.id)).toEqual([]);
  });

  it("giriş yapılmamışsa ya da alan yoksa yönlendirir", async () => {
    const data = form();
    request.userId = null;
    await expect(addEntry({}, data)).rejects.toMatchObject({
      digest: expect.stringContaining("/giris"),
    });
    const newcomer = await getDb().user.create({
      data: { name: "Yeni", email: `${crypto.randomUUID()}@ornek.com` },
    });
    request.userId = newcomer.id;
    await expect(addEntry({}, data)).rejects.toMatchObject({
      digest: expect.stringContaining("/alan/yeni"),
    });
  });
});
