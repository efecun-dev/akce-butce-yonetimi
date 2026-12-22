import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";

/** Giriş ve kayıt sayfalarının ortak yerleşimi: üstte logo, ortada tek kart */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="bg-bg flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-4 md:px-6">
        <Link href="/" aria-label="Akçe ana sayfa" className="rounded-md">
          <Logo size={32} />
        </Link>
        <ThemeToggleButton />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 sm:items-center sm:pt-0">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
      <footer className="text-muted px-4 pb-6 text-center text-xs">
        Akçe · Aileler ve şirketler için gelir-gider takibi
      </footer>
    </div>
  );
}
