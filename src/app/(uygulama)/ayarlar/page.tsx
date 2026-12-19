import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Ayarlar · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Ayarlar" description="Çalışma alanı, üyeler ve tercihler" />
      <ComingSoon phase={3}>Çalışma alanı ve üye ayarları burada olacak.</ComingSoon>
    </>
  );
}
