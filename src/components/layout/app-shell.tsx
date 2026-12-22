import type { ReactNode } from "react";
import { MobileHeader } from "./mobile-header";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { WorkspaceSwitcherSlot } from "./workspace-switcher-loader";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar workspaceSwitcher={<WorkspaceSwitcherSlot />} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader workspaceSwitcher={<WorkspaceSwitcherSlot variant="compact" />} />
        <main className="w-full flex-1 px-4 pt-4 pb-20 md:px-6 md:pt-5 md:pb-8">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
