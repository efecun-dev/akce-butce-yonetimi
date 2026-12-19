import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "İşlemler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="İşlemler" description="Gelir, gider ve transferler" />
      <ComingSoon phase={5}>İşlem ekleme, listeleme ve arama burada olacak.</ComingSoon>
    </>
  );
}
