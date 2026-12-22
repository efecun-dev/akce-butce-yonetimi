import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Amount, Badge, Button, Card, CardDescription } from "@/components/ui";
import { formatMonth, formatShare } from "@/lib/format";

export const metadata: Metadata = { title: "Özet · Akçe" };

// Örnek veri: Aşama 7'de veritabanından gelecek
const ay = new Date("2026-12-01T12:00:00Z");
const gelir = 100000;
const ozet = [
  { label: "Gelir", value: gelir, tone: "income" },
  { label: "Gider", value: 77500, tone: "expense" },
  { label: "Birikim", value: 18000, tone: "neutral" },
  { label: "Kalan", value: 4500, tone: "neutral" },
] as const;

export default function PanelPage() {
  return (
    <>
      <PageHeader
        title="Özet"
        description={formatMonth(ay)}
        actions={<Button>İşlem ekle</Button>}
      />
      <div className="mb-3 flex items-center gap-2">
        <Badge>Örnek veri</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ozet.map((k) => (
          <Card key={k.label} className="p-3.5">
            <CardDescription>{k.label}</CardDescription>
            <Amount value={k.value} tone={k.tone} className="text-amount mt-0.5 block" />
            {k.label !== "Gelir" && (
              <p className="text-muted mt-1 text-xs">Gelirin {formatShare(k.value, gelir)}</p>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
