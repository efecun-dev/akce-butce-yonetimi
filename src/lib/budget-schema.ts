import { z } from "zod";
import { alertThresholds } from "@/lib/budget-status";
import { isMonthKey } from "@/lib/month";
import { amountField } from "@/lib/transaction-schema";

export const budgetSchema = z.object({
  categoryId: z.string().min(1),
  month: z.string().refine(isMonthKey),
  /** Kuruş */
  amount: amountField,
  alertThreshold: z
    .string()
    .transform(Number)
    .pipe(z.literal(alertThresholds, { error: "Ne zaman uyarılacağını seç." })),
});

export type BudgetInput = z.output<typeof budgetSchema>;
