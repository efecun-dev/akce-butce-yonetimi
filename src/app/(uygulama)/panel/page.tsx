import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Button, Card, CardDescription } from "@/components/ui";

export const metadata: Metadata = { title: "Özet · Akçe" };

// Örnek veri: Aşama 7'de veritabanından gelecek
const ozet = [
  { label: "Gelir", value: "₺100.000", tone: "text-income" },
  { label: "Gider", value: "₺77.500", tone: "text-expense" },
  { label: "Birikim", value: "₺18.000", tone: "" },
  { label: "Kalan", value: "₺4.500", tone: "" },
];

export default function PanelPage() {
  return (
    <>
      <PageHeader title="Özet" description="Aralık 2026" actions={<Button>İşlem ekle</Button>} />
      <div className="mb-3 flex items-center gap-2">
        <Badge>Örnek veri</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ozet.map((k) => (
          <Card key={k.label} className="p-4">
            <CardDescription>{k.label}</CardDescription>
            <p className={`text-amount mt-1 ${k.tone}`}>{k.value}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
