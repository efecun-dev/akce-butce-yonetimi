import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRightIcon, TagsIcon, WalletIcon } from "@/components/icons";
import { PageHeader } from "@/components/layout/page-header";
import { ThemeSegmented } from "@/components/theme/theme-toggle";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import {
  WorkspaceSettings,
  WorkspaceSettingsSkeleton,
} from "@/components/workspace/workspace-settings";

export const metadata: Metadata = { title: "Ayarlar · Akçe" };

const mobileLinks = [
  {
    href: "/hesaplar",
    label: "Hesaplar",
    description: "Banka, nakit, kredi kartı ve birikim",
    icon: WalletIcon,
  },
  {
    href: "/kategoriler",
    label: "Kategoriler",
    description: "Gelir ve gider başlıkları",
    icon: TagsIcon,
  },
];

export default function Page() {
  return (
    <>
      <PageHeader title="Ayarlar" description="Çalışma alanı, üyeler ve tercihler" />
      <div className="flex flex-col gap-3">
        {/* Mobil alt menüde yer olmayan sayfalar */}
        <nav
          aria-label="Diğer sayfalar"
          className="border-line bg-surface divide-line divide-y overflow-hidden rounded-lg border md:hidden"
        >
          {mobileLinks.map(({ href, label, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="hover:bg-surface-2 focus-visible:outline-primary flex items-center gap-3 px-4 py-3 transition focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <Icon width={18} height={18} className="text-muted shrink-0" />
              <span className="flex flex-1 flex-col leading-tight">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-muted text-xs">{description}</span>
              </span>
              <ChevronRightIcon width={16} height={16} className="text-muted shrink-0" />
            </Link>
          ))}
        </nav>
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
