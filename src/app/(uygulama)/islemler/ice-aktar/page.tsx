import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon } from "@/components/icons";
import { PageHeader } from "@/components/layout/page-header";
import { ImportView } from "@/components/transactions/import/import-view";
import { TransactionsSkeleton } from "@/components/transactions/transactions-view";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "İçe aktar · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="İçe aktar"
        description="Banka ekstresindeki işlemleri topluca ekle"
        actions={
          <Link href="/islemler" className={buttonClass({ variant: "secondary" })}>
            <ChevronLeftIcon width={16} height={16} />
            İşlemler
          </Link>
        }
      />
      <Suspense fallback={<TransactionsSkeleton />}>
        <ImportView />
      </Suspense>
    </>
  );
}
