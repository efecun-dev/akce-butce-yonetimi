import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Bütçeler · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Bütçeler" description="Kategori bazında aylık limitler" />
      <ComingSoon phase={6}>Aylık bütçe limitleri ve uyarılar burada olacak.</ComingSoon>
    </>
  );
}
