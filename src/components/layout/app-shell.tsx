import type { ReactNode } from "react";
import { QuickAddSlot } from "@/components/transactions/quick-add-slot";
import { ToastProvider } from "@/components/ui";
import { MobileHeader } from "./mobile-header";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { WorkspaceSwitcherSlot } from "./workspace-switcher-loader";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div className="flex min-h-dvh">
        <Sidebar
          workspaceSwitcher={<WorkspaceSwitcherSlot />}
          quickAdd={<QuickAddSlot variant="sidebar" />}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader workspaceSwitcher={<WorkspaceSwitcherSlot variant="compact" />} />
          <main className="w-full flex-1 px-4 pt-4 pb-32 md:px-6 md:pt-5 md:pb-8">{children}</main>
        </div>
        <QuickAddSlot variant="floating" />
        <MobileNav />
      </div>
    </ToastProvider>
  );
}
