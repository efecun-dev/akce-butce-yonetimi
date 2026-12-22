import { CenteredLayout } from "@/components/layout/centered-layout";

export default function SetupLayout({ children }: LayoutProps<"/">) {
  return <CenteredLayout maxWidth={480}>{children}</CenteredLayout>;
}
