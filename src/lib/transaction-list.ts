import "server-only";
import { cache } from "react";
import {
  Prisma,
  type AccountType,
  type CategoryKind,
  type TransactionType,
} from "@/generated/prisma/client";
import { toKurus } from "@/lib/account-balance";
import { getDb } from "@/lib/db";
import { FOLD_FROM, FOLD_TO, foldText } from "@/lib/fold-text";
import { parseMoney } from "@/lib/format";
import { periodRange, type TransactionFilters } from "@/lib/transaction-filters";

export const PAGE_SIZE = 50;

export type TransactionSummary = {
  id: string;
  type: TransactionType;
  /** Her zaman artı: "250.00" */
  amount: string;
  /** "2026-12-24" */
  date: string;
  note: string | null;
  accountId: string;
  accountName: string;
  /** Yalnızca transferde: paranın gittiği hesap */
  toAccountId: string | null;
  toAccountName: string | null;
  category: { id: string; name: string; icon: string | null; color: string | null } | null;
  /** Tekrarlayan bir işlemden otomatik eklendi */
  isRecurring: boolean;
};

export type TransactionPage = {
  /** Önce tarihe, aynı günde eklenme sırasına göre en yeni */
  items: TransactionSummary[];
  /** Filtreye uyan bütün işlemler, yalnızca bu sayfadakiler değil */
  count: number;
  /** Kuruş */
  totals: { income: number; expense: number; transfer: number };
  page: number;
  pageCount: number;
};

/** Filtrelere uyan işlemlerin bir sayfası ve bütününün toplamları */
export async function listTransactions(
  workspaceId: string,
  filters: TransactionFilters,
  pageSize = PAGE_SIZE,
): Promise<TransactionPage> {
  const matching = matchingTransactions(workspaceId, filters);
  const [items, [summary]] = await Promise.all([
    fetchPage(matching, filters.page, pageSize),
    getDb().$queryRaw<{ count: number; income: string; expense: string; transfer: string }[]>`
      SELECT
        count(*)::int AS "count",
        coalesce(sum(t."amount") FILTER (WHERE t."type" = 'INCOME'), 0)::text AS "income",
        coalesce(sum(t."amount") FILTER (WHERE t."type" = 'EXPENSE'), 0)::text AS "expense",
        coalesce(sum(t."amount") FILTER (WHERE t."type" = 'TRANSFER'), 0)::text AS "transfer"
      ${matching}`,
  ]);

  const pageCount = Math.max(Math.ceil(summary.count / pageSize), 1);
  const page = Math.min(filters.page, pageCount);
  return {
    // Adresteki sayfa artık yoksa (filtre daraldı, işlem silindi) son sayfa gösterilir
    items: page === filters.page ? items : await fetchPage(matching, page, pageSize),
    count: summary.count,
    totals: {
      income: toKurus(summary.income),
      expense: toKurus(summary.expense),
      transfer: toKurus(summary.transfer),
    },
    page,
    pageCount,
  };
}

type Row = Omit<TransactionSummary, "category"> & {
  categoryId: string | null;
  categoryName: string | null;
  icon: string | null;
  color: string | null;
};

async function fetchPage(matching: Prisma.Sql, page: number, pageSize: number) {
  const rows = await getDb().$queryRaw<Row[]>`
    SELECT
      t."id", t."type"::text AS "type", t."amount"::text AS "amount", t."note",
      t."recurring_id" IS NOT NULL AS "isRecurring",
      to_char(t."date", 'YYYY-MM-DD') AS "date",
      a."id" AS "accountId", a."name" AS "accountName",
      target."id" AS "toAccountId", target."name" AS "toAccountName",
      c."id" AS "categoryId", c."name" AS "categoryName", c."icon", c."color"
    ${matching}
    ORDER BY t."date" DESC, t."created_at" DESC, t."id" DESC
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
  return rows.map(({ categoryId, categoryName, icon, color, ...row }): TransactionSummary => ({
    ...row,
    category:
      categoryId && categoryName ? { id: categoryId, name: categoryName, icon, color } : null,
  }));
}

/** Sorguların ortak FROM ve WHERE bölümü */
function matchingTransactions(workspaceId: string, filters: TransactionFilters): Prisma.Sql {
  const where = [Prisma.sql`t."workspace_id" = ${workspaceId}`];
  const range = periodRange(filters);
  if (range) {
    where.push(Prisma.sql`t."date" BETWEEN ${range.from}::date AND ${range.to}::date`);
  }
  if (filters.type) where.push(Prisma.sql`t."type"::text = ${filters.type}`);
  if (filters.accountId) {
    where.push(Prisma.sql`${filters.accountId} IN (t."account_id", t."to_account_id")`);
  }
  if (filters.categoryId) {
    // Üst kategori seçilince alt kategorilerinin işlemleri de gelir
    where.push(Prisma.sql`${filters.categoryId} IN (c."id", c."parent_id")`);
  }
  const search = searchCondition(filters.search);
  if (search) where.push(search);

  return Prisma.sql`
    FROM "transactions" t
    JOIN "finance_accounts" a ON a."id" = t."account_id"
    LEFT JOIN "finance_accounts" target ON target."id" = t."to_account_id"
    LEFT JOIN "categories" c ON c."id" = t."category_id"
    LEFT JOIN "categories" parent ON parent."id" = c."parent_id"
    WHERE ${Prisma.join(where, " AND ")}`;
}

/** Yazılan her kelime açıklamada, kategoride ya da hesapta geçmeli; tutar yazıldıysa tutar da aranır */
function searchCondition(search: string): Prisma.Sql | null {
  const words = foldText(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const text = Prisma.sql`lower(translate(
    concat_ws(' ', t."note", c."name", parent."name", a."name", target."name"),
    ${FOLD_FROM}, ${FOLD_TO}))`;
  const byText = Prisma.join(
    words.map((word) => Prisma.sql`strpos(${text}, ${word}) > 0`),
    " AND ",
  );

  const amount = parseMoney(search);
  if (amount === null || amount <= 0) return Prisma.sql`(${byText})`;
  // Kuruş yazılmadıysa "250", 250,50 tutarını da bulur
  const byAmount = /[,.]\d{1,2}\D*$/.test(search)
    ? Prisma.sql`t."amount" = ${String(amount)}::numeric`
    : Prisma.sql`trunc(t."amount") = ${String(amount)}::numeric`;
  return Prisma.sql`((${byText}) OR ${byAmount})`;
}

export type FilterOptions = {
  accounts: {
    id: string;
    name: string;
    type: AccountType;
    color: string | null;
    isArchived: boolean;
  }[];
  /** Ana kategori, hemen ardından alt kategorileri; giderler önce */
  categories: {
    id: string;
    name: string;
    kind: CategoryKind;
    icon: string | null;
    color: string | null;
    parentName: string | null;
    isArchived: boolean;
  }[];
};

/** Filtrelerde seçilebilecek hesap ve kategoriler: eski işlemler bulunabilsin diye arşivdekiler de var */
export const getFilterOptions = cache(async (workspaceId: string): Promise<FilterOptions> => {
  const db = getDb();
  const [accounts, rows] = await Promise.all([
    db.financeAccount.findMany({
      where: { workspaceId },
      orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { id: true, name: true, type: true, color: true, isArchived: true },
    }),
    db.category.findMany({
      where: { workspaceId },
      orderBy: [{ isArchived: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        parentId: true,
        name: true,
        kind: true,
        icon: true,
        color: true,
        isArchived: true,
      },
    }),
  ]);

  const withChildren = (kind: CategoryKind) =>
    rows
      .filter((c) => c.kind === kind && c.parentId === null)
      .flatMap((parent) => [
        { ...parent, parentName: null },
        ...rows
          .filter((c) => c.parentId === parent.id)
          .map((child) => ({
            ...child,
            parentName: parent.name,
            isArchived: child.isArchived || parent.isArchived,
          })),
      ])
      .map(({ id, name, icon, color, parentName, isArchived }) => ({
        id,
        name,
        kind,
        icon,
        color,
        parentName,
        isArchived,
      }));

  return { accounts, categories: [...withChildren("EXPENSE"), ...withChildren("INCOME")] };
});

/**
 * Bu alanda olmayan hesabı ve türe uymayan kategoriyi filtreden çıkarır. Alan değişince ya da
 * silinmiş bir hesabın adresi açılınca liste sebepsiz boş görünmesin diye.
 */
export function dropUnknown(
  filters: TransactionFilters,
  { accounts, categories }: FilterOptions,
): TransactionFilters {
  const account = accounts.find((a) => a.id === filters.accountId);
  const category = categories.find((c) => c.id === filters.categoryId);
  const matchesType = !filters.type || category?.kind === filters.type;
  return {
    ...filters,
    accountId: account?.id ?? null,
    categoryId: category && matchesType ? category.id : null,
  };
}
