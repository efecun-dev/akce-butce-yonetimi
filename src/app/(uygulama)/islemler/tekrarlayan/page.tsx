import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon } from "@/components/icons";
import { PageHeader } from "@/components/layout/page-header";
import { RecurringView } from "@/components/transactions/recurring-view";
import { TransactionsSkeleton } from "@/components/transactions/transactions-view";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Tekrarlayan işlemler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Tekrarlayan işlemler"
        description="Günü gelince kendiliğinden eklenir"
        actions={
          <Link href="/islemler" className={buttonClass({ variant: "secondary" })}>
            <ChevronLeftIcon width={16} height={16} />
            İşlemler
          </Link>
        }
      />
      <Suspense fallback={<TransactionsSkeleton />}>
        <RecurringView />
      </Suspense>
    </>
  );
}
