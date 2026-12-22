import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRightIcon, WalletIcon } from "@/components/icons";
import { PageHeader } from "@/components/layout/page-header";
import { ThemeSegmented } from "@/components/theme/theme-toggle";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import {
  WorkspaceSettings,
  WorkspaceSettingsSkeleton,
} from "@/components/workspace/workspace-settings";

export const metadata: Metadata = { title: "Ayarlar · Akçe" };

export default function Page() {
  return (
    <>
      <PageHeader title="Ayarlar" description="Çalışma alanı, üyeler ve tercihler" />
      <div className="flex flex-col gap-3">
        {/* Mobil alt menüde yer olmayan sayfalar */}
        <Link
          href="/hesaplar"
          className="border-line bg-surface hover:bg-surface-2 focus-visible:outline-primary flex items-center gap-3 rounded-lg border px-4 py-3 transition focus-visible:outline-2 md:hidden"
        >
          <WalletIcon width={18} height={18} className="text-muted shrink-0" />
          <span className="flex flex-1 flex-col leading-tight">
            <span className="text-sm font-medium">Hesaplar</span>
            <span className="text-muted text-xs">Banka, nakit, kredi kartı ve birikim</span>
          </span>
          <ChevronRightIcon width={16} height={16} className="text-muted shrink-0" />
        </Link>
        <Suspense fallback={<WorkspaceSettingsSkeleton />}>
          <WorkspaceSettings />
        </Suspense>
        <Card>
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Görünüm</CardTitle>
              <CardDescription>Sistem seçilirse cihazının ayarı izlenir</CardDescription>
            </div>
          </CardHeader>
          <ThemeSegmented />
        </Card>
      </div>
    </>
  );
}
