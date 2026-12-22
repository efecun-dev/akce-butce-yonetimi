import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AccountsSkeleton,
  AccountsView,
  NewAccountSlot,
} from "@/components/accounts/accounts-view";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Hesaplar · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Hesaplar"
        description="Banka, nakit, kredi kartı ve birikim"
        actions={
          <Suspense fallback={null}>
            <NewAccountSlot />
          </Suspense>
        }
      />
      <Suspense fallback={<AccountsSkeleton />}>
        <AccountsView />
      </Suspense>
    </>
  );
}
