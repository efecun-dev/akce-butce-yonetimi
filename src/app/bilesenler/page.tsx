import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui";

export const metadata: Metadata = { title: "Bileşenler · Akçe" };

const kategoriler = [
  { value: "market", label: "Market" },
  { value: "kira", label: "Kira ve aidat" },
  { value: "fatura", label: "Faturalar" },
];

export default function BilesenlerPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 p-6 md:p-10">
      <header className="flex flex-col gap-2">
        <Logo size={40} />
        <h1 className="font-display text-3xl font-bold tracking-tight">Bileşenler</h1>
        <p className="text-muted">
          Tasarım sisteminin temel parçaları. Geliştirme için önizleme sayfası.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Butonlar</CardTitle>
        </CardHeader>
        <div className="flex flex-wrap items-center gap-3">
          <Button>İşlem ekle</Button>
          <Button variant="secondary">Vazgeç</Button>
          <Button variant="ghost">Tümünü gör</Button>
          <Button variant="danger">Sil</Button>
          <Button size="sm">Küçük</Button>
          <Button size="lg">Büyük</Button>
          <Button disabled>Pasif</Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rozetler</CardTitle>
        </CardHeader>
        <div className="flex flex-wrap gap-2">
          <Badge>Taslak</Badge>
          <Badge tone="income">Gelir</Badge>
          <Badge tone="expense">Gider</Badge>
          <Badge tone="warn">Limite yakın</Badge>
          <Badge tone="error">Limit aşıldı</Badge>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Form alanları</CardTitle>
            <CardDescription>Etiket, yardım metni ve hata durumu</CardDescription>
          </div>
        </CardHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            id="tutar"
            label="Tutar"
            placeholder="₺0,00"
            inputMode="decimal"
            hint="Kuruş için virgül kullan"
          />
          <Select id="kategori" label="Kategori" placeholder="Kategori seç" options={kategoriler} />
          <Input id="not" label="Not" placeholder="İsteğe bağlı" />
          <Input id="tarih" label="Tarih" type="date" error="Tarih gelecekte olamaz" />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardDescription>Gelir</CardDescription>
          <p className="text-amount text-income mt-1">₺100.000</p>
        </Card>
        <Card>
          <CardDescription>Gider</CardDescription>
          <p className="text-amount text-expense mt-1">₺77.500</p>
        </Card>
        <Card>
          <CardDescription>Net</CardDescription>
          <p className="text-amount mt-1">₺22.500</p>
        </Card>
      </div>
    </main>
  );
}
