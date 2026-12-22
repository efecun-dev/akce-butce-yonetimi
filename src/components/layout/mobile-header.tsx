import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ChevronDownIcon } from "@/components/icons";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";
import { UserMenu } from "./user-menu";

export function MobileHeader() {
  return (
    <header className="border-line bg-bg/95 sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 backdrop-blur md:hidden">
      <Link href="/panel" aria-label="Akçe ana sayfa">
        <Logo size={24} />
      </Link>
      <div className="flex items-center gap-2">
        <ThemeToggleButton />
        <button
          type="button"
          className="border-line bg-surface flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium"
        >
          Ev bütçesi
          <ChevronDownIcon className="text-muted" />
        </button>
        <UserMenu variant="compact" />
      </div>
    </header>
  );
}
