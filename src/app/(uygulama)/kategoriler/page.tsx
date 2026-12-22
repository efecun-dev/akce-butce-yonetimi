import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CategoriesSkeleton,
  CategoriesView,
  NewCategorySlot,
} from "@/components/categories/categories-view";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Kategoriler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Kategoriler"
        description="Gelir ve giderlerin gruplandığı başlıklar"
        actions={
          <Suspense fallback={null}>
            <NewCategorySlot />
          </Suspense>
        }
      />
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesView />
      </Suspense>
    </>
  );
}
