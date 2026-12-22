import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";
import { UserMenu } from "./user-menu";

export function MobileHeader({ workspaceSwitcher }: { workspaceSwitcher: ReactNode }) {
  return (
    <header className="border-line bg-bg/95 sticky top-0 z-30 flex h-12 items-center justify-between border-b px-4 backdrop-blur md:hidden">
      <Link href="/panel" aria-label="Akçe ana sayfa">
        <Logo size={22} />
      </Link>
      <div className="flex items-center gap-2">
        <ThemeToggleButton />
        {workspaceSwitcher}
        <UserMenu variant="compact" />
      </div>
    </header>
  );
}
