import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

// latin-ext: Türkçe karakterler (ş, ğ, ı, İ) için gerekli
const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Akçe",
  description: "Aileler ve şirketler için gelir-gider takibi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme açılış betiğiyle sunucu çıktısından önce değiştiği için uyarı bastırılır
    <html
      lang="tr"
      data-theme="dark"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
