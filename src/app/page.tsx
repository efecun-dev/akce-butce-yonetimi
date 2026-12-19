import { Logo } from "@/components/brand/logo";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="border-line bg-surface text-muted rounded-sm border px-3 py-1 text-sm">
        Yakında
      </span>
      <Logo size={64} />
      <p className="text-muted">Gelir ve giderlerini tek yerden takip et.</p>
      <p className="text-amount text-income">₺12.450,75</p>
    </main>
  );
}
