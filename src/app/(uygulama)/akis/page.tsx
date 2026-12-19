import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Nakit akışı · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Nakit akışı" description="Paranın nereden gelip nereye gittiği" />
      <ComingSoon phase={8}>Gelirlerden giderlere akan Sankey görünümü burada olacak.</ComingSoon>
    </>
  );
}
