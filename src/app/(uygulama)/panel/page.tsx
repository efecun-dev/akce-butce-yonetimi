import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton, DashboardView } from "@/components/dashboard/dashboard-view";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Özet · Akçe" };

export default function Page({ searchParams }: PageProps<"/panel">) {
  return (
    <>
      <PageHeader title="Özet" description="Ayın geliri, gideri ve birikimi" />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
