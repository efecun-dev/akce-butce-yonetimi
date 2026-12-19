"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ChevronDownIcon } from "@/components/icons";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/cn";
import { isActive, navItems } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-line bg-bg sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r px-4 py-5 md:flex">
      <Link href="/panel" className="px-2" aria-label="Akçe ana sayfa">
        <Logo size={28} />
      </Link>

      {/* Çalışma alanı seçici: Aşama 3'te gerçek alanlara bağlanacak */}
      <button
        type="button"
        className="border-line bg-surface hover:bg-surface-2 flex h-11 items-center justify-between rounded-md border px-3 text-left text-sm transition"
      >
        <span className="flex flex-col leading-tight">
          <span className="text-muted text-xs">Çalışma alanı</span>
          <span className="font-medium">Ev bütçesi</span>
        </span>
        <ChevronDownIcon className="text-muted" />
      </button>

      <nav aria-label="Ana menü" className="flex flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition",
                active ? "bg-surface-2 text-text" : "text-muted hover:bg-surface hover:text-text",
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="bg-primary absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-full"
                />
              )}
              <Icon />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-md px-2 py-2">
        <span className="bg-surface-2 flex size-9 items-center justify-center rounded-full text-sm font-semibold">
          E
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-sm font-medium">Efe</span>
          <span className="text-muted text-xs">Sahip</span>
        </span>
        <ThemeToggleButton />
      </div>
    </aside>
  );
}
