import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetsSkeleton, BudgetsView } from "@/components/budgets/budgets-view";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Bütçeler · Akçe" };

export default function Page({ searchParams }: PageProps<"/butceler">) {
  return (
    <>
      <PageHeader title="Bütçeler" description="Kategori bazında aylık limitler" />
      <Suspense fallback={<BudgetsSkeleton />}>
        <BudgetsView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
