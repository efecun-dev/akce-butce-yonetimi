"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/cn";
import { isActive, navItems } from "./nav-items";
import { UserMenu } from "./user-menu";

export function Sidebar({ workspaceSwitcher }: { workspaceSwitcher: ReactNode }) {
  const pathname = usePathname();

  return (
    <aside className="border-line bg-bg sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r px-4 py-5 md:flex">
      <Link href="/panel" className="px-2" aria-label="Akçe ana sayfa">
        <Logo size={28} />
      </Link>

      {workspaceSwitcher}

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

      <div className="mt-auto flex items-center gap-2">
        <UserMenu />
        <ThemeToggleButton />
      </div>
    </aside>
  );
}
