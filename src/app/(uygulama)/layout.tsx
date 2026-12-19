import { AppShell } from "@/components/layout/app-shell";

export default function UygulamaLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
