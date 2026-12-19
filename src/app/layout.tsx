import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Akçe",
  description: "Aileler ve şirketler için gelir-gider takibi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
