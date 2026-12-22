import type { Metadata } from "next";
import { Suspense } from "react";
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
      <div className="flex flex-col gap-4">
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
