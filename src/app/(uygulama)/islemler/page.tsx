import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  TransactionsSkeleton,
  TransactionsView,
} from "@/components/transactions/transactions-view";

export const metadata: Metadata = { title: "İşlemler · Akçe" };

export default function Page({ searchParams }: PageProps<"/islemler">) {
  return (
    <>
      <PageHeader title="İşlemler" description="Gelir, gider ve transferler" />
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
