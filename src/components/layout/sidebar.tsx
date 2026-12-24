"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ThemeToggleButton } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/cn";
import { isActive, navItems } from "./nav-items";
import { UserMenu } from "./user-menu";

type SidebarProps = { workspaceSwitcher: ReactNode; quickAdd: ReactNode };

export function Sidebar({ workspaceSwitcher, quickAdd }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="border-line bg-bg sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-4 border-r px-3 py-4 md:flex">
      <Link href="/panel" className="px-2" aria-label="Akçe ana sayfa">
        <Logo size={24} />
      </Link>

      <div className="flex flex-col gap-2">
        {workspaceSwitcher}
        {quickAdd}
      </div>

      <nav aria-label="Ana menü" className="flex flex-col gap-0.5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "h-control relative flex items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition",
                active ? "bg-surface-2 text-text" : "text-muted hover:bg-surface hover:text-text",
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="bg-primary absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full"
                />
              )}
              <Icon width={18} height={18} />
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
