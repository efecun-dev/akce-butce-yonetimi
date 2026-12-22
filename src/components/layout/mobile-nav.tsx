"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { isActive, navItems } from "./nav-items";

const items = navItems.filter((item) => item.mobile);

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Ana menü"
      className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition",
                  active ? "text-text" : "text-muted hover:text-text",
                )}
              >
                <Icon width={20} height={20} />
                {label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[3px] w-4 rounded-full",
                    active ? "bg-primary" : "bg-transparent",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
