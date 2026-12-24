-- CreateEnum
CREATE TYPE "recurrence_frequency" AS ENUM ('WEEKLY', 'MONTHLY', 'YEARLY');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "recurring_id" TEXT;

-- CreateTable
CREATE TABLE "recurring_transactions" (
    "id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "type" "transaction_type" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "account_id" TEXT NOT NULL,
    "to_account_id" TEXT,
    "category_id" TEXT,
    "note" TEXT,
    "frequency" "recurrence_frequency" NOT NULL,
    "start_date" DATE NOT NULL,
    "next_date" DATE NOT NULL,
    "end_date" DATE,
    "is_paused" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "recurring_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recurring_transactions_workspace_id_next_date_idx" ON "recurring_transactions"("workspace_id", "next_date");

-- CreateIndex
CREATE INDEX "recurring_transactions_account_id_idx" ON "recurring_transactions"("account_id");

-- CreateIndex
CREATE INDEX "recurring_transactions_to_account_id_idx" ON "recurring_transactions"("to_account_id");

-- CreateIndex
CREATE INDEX "recurring_transactions_category_id_idx" ON "recurring_transactions"("category_id");

-- CreateIndex
CREATE INDEX "transactions_recurring_id_idx" ON "transactions"("recurring_id");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_recurring_id_fkey" FOREIGN KEY ("recurring_id") REFERENCES "recurring_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "finance_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_transactions" ADD CONSTRAINT "recurring_transactions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Kurallar: tutar ve tür alanları transactions tablosuyla aynı; tekrar başlangıçtan önce olamaz
-- ---------------------------------------------------------------------------
ALTER TABLE "recurring_transactions"
  ADD CONSTRAINT "recurring_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "recurring_dates_order" CHECK (
    "next_date" >= "start_date" AND ("end_date" IS NULL OR "end_date" >= "start_date")),
  ADD CONSTRAINT "recurring_type_fields" CHECK (
    ("type" = 'TRANSFER'
      AND "to_account_id" IS NOT NULL
      AND "to_account_id" <> "account_id"
      AND "category_id" IS NULL)
    OR
    ("type" IN ('INCOME', 'EXPENSE')
      AND "to_account_id" IS NULL
      AND "category_id" IS NOT NULL)
  );

-- Satır düzeyi güvenlik: Supabase Data API bu tabloya erişemez (ilk migration ile aynı kural)
ALTER TABLE "recurring_transactions" ENABLE ROW LEVEL SECURITY;
