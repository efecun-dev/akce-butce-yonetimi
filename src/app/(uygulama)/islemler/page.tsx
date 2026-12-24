import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  RecentTransactions,
  RecentTransactionsSkeleton,
} from "@/components/transactions/recent-transactions";

export const metadata: Metadata = { title: "İşlemler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="İşlemler" description="Gelir, gider ve transferler" />
      <Suspense fallback={<RecentTransactionsSkeleton />}>
        <RecentTransactions />
      </Suspense>
    </>
  );
}
