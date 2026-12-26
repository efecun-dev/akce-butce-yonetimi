import "server-only";
import { toKurus } from "@/lib/account-balance";
import { getDb } from "@/lib/db";
import { firstDay, shiftMonth, type MonthKey } from "@/lib/month";

/** Bir ayın toplamları. Bütün tutarlar kuruş. */
export type MonthTotals = {
  month: MonthKey;
  income: number;
  expense: number;
  /** Gelir − gider; gider fazlaysa eksi */
  net: number;
  /**
   * Birikim hesaplarındaki artış: oraya giden transferler ve gelirler, oradan çıkanlar düşülmüş.
   * Birikimden harcanan ayda eksi.
   */
  saving: number;
  /** Netin birikime gitmeyen bölümü: öbür hesaplardaki değişim */
  left: number;
};

type Row = { month: MonthKey; income: string; expense: string; saving: string };

/**
 * Verilen ayda biten art arda ayların toplamları, eskiden yeniye. İşlemsiz aylar sıfırla gelir.
 * İleri tarihli işlemler de sayılır: bakiyeye ve bütçeye de hemen yansırlar.
 */
export async function getMonthlyTotals(
  workspaceId: string,
  lastMonth: MonthKey,
  count: number,
): Promise<MonthTotals[]> {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(lastMonth, i - count + 1));
  const rows = await getDb().$queryRaw<Row[]>`
    SELECT
      to_char(t."date", 'YYYY-MM') AS "month",
      coalesce(sum(t."amount") FILTER (WHERE t."type" = 'INCOME'), 0)::text AS "income",
      coalesce(sum(t."amount") FILTER (WHERE t."type" = 'EXPENSE'), 0)::text AS "expense",
      sum(
        CASE WHEN a."type" <> 'SAVINGS' THEN 0
          WHEN t."type" = 'INCOME' THEN t."amount"
          ELSE -t."amount" END
        + CASE WHEN target."type" = 'SAVINGS' THEN t."amount" ELSE 0 END
      )::text AS "saving"
    FROM "transactions" t
    JOIN "finance_accounts" a ON a."id" = t."account_id"
    LEFT JOIN "finance_accounts" target ON target."id" = t."to_account_id"
    WHERE t."workspace_id" = ${workspaceId}
      AND t."date" >= ${firstDay(months[0])}::date
      AND t."date" < ${firstDay(shiftMonth(lastMonth, 1))}::date
    GROUP BY 1`;

  return months.map((month) => {
    const row = rows.find((r) => r.month === month);
    const [income, expense, saving] = [row?.income, row?.expense, row?.saving].map(toKurus);
    const net = income - expense;
    return { month, income, expense, net, saving, left: net - saving };
  });
}

export type MonthSummary = {
  current: MonthTotals;
  /** Karşılaştırma için bir önceki ay */
  previous: MonthTotals;
};

/** Ayın toplamları ve bir önceki ayınkiler */
export async function getMonthSummary(workspaceId: string, month: MonthKey): Promise<MonthSummary> {
  const [previous, current] = await getMonthlyTotals(workspaceId, month, 2);
  return { current, previous };
}

export type CategoryTotal = {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  /** Kuruş */
  amount: number;
};

/**
 * Ayın giderinin ana kategorilere dağılımı, çoktan aza. Alt kategoriler üstlerine katılır, arşivdekiler
 * de vardır: toplamları ayın giderine eşittir.
 */
export async function getCategorySpending(
  workspaceId: string,
  month: MonthKey,
): Promise<CategoryTotal[]> {
  const rows = await getDb().$queryRaw<(Omit<CategoryTotal, "amount"> & { amount: string })[]>`
    SELECT main."id", main."name", main."icon", main."color", sum(t."amount")::text AS "amount"
    FROM "transactions" t
    JOIN "categories" c ON c."id" = t."category_id"
    JOIN "categories" main ON main."id" = coalesce(c."parent_id", c."id")
    WHERE t."workspace_id" = ${workspaceId}
      AND t."type" = 'EXPENSE'
      AND t."date" >= ${firstDay(month)}::date
      AND t."date" < ${firstDay(shiftMonth(month, 1))}::date
    GROUP BY main."id"
    ORDER BY sum(t."amount") DESC, main."name", main."id"`;
  return rows.map((row) => ({ ...row, amount: toKurus(row.amount) }));
}
