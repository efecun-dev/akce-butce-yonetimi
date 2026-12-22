import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesSkeleton, CategoriesView } from "@/components/categories/categories-view";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Kategoriler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Kategoriler" description="Gelir ve giderlerin gruplandığı başlıklar" />
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesView />
      </Suspense>
    </>
  );
}
