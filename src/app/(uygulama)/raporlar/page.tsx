import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Raporlar · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Raporlar" description="Ay karşılaştırma ve dışa aktarma" />
      <ComingSoon phase={9}>
        Aylık raporlar ve CSV, Excel, PDF dışa aktarma burada olacak.
      </ComingSoon>
    </>
  );
}
