import { z } from "zod";
import { isMonthKey } from "@/lib/month";
import { amountField } from "@/lib/transaction-schema";

export const budgetSchema = z.object({
  categoryId: z.string().min(1),
  month: z.string().refine(isMonthKey),
  /** Kuruş */
  amount: amountField,
});

export type BudgetInput = z.output<typeof budgetSchema>;
