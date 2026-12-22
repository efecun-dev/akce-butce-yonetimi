import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";

/** Giriş, kayıt ve kurulum sayfalarının ortak yerleşimi: üstte logo, ortada tek kart */
export function CenteredLayout({
  children,
  maxWidth = 360,
}: {
  children: ReactNode;
  maxWidth?: number;
}) {
  return (
    <div className="bg-bg flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3 md:px-6">
        <Link href="/" aria-label="Akçe ana sayfa" className="rounded-md">
          <Logo size={26} />
        </Link>
        <ThemeToggleButton />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 sm:items-center sm:pt-0">
        <div className="w-full" style={{ maxWidth }}>
          {children}
        </div>
      </main>
      <footer className="text-muted px-4 pb-6 text-center text-xs">
        Akçe · Aileler ve şirketler için gelir-gider takibi
      </footer>
    </div>
  );
}
