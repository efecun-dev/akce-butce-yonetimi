import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ImportIcon, RepeatIcon } from "@/components/icons";
import { PageHeader } from "@/components/layout/page-header";
import {
  TransactionsSkeleton,
  TransactionsView,
} from "@/components/transactions/transactions-view";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "İşlemler · Akçe" };

export default function Page({ searchParams }: PageProps<"/islemler">) {
  return (
    <>
      <PageHeader
        title="İşlemler"
        description="Gelir, gider ve transferler"
        actions={
          <>
            <Link href="/islemler/ice-aktar" className={buttonClass({ variant: "secondary" })}>
              <ImportIcon width={16} height={16} />
              {/* Dar ekranda iki düğme başlığı sıkıştırmasın */}
              <span className="sr-only sm:not-sr-only">İçe aktar</span>
            </Link>
            <Link href="/islemler/tekrarlayan" className={buttonClass({ variant: "secondary" })}>
              <RepeatIcon width={16} height={16} />
              Tekrarlayanlar
            </Link>
          </>
        }
      />
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
