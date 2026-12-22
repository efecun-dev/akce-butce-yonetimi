import type { ComponentType, SVGProps } from "react";
import {
  AkisIcon,
  AyarlarIcon,
  ButcelerIcon,
  IslemlerIcon,
  OzetIcon,
  RaporlarIcon,
  TagsIcon,
  WalletIcon,
} from "@/components/icons";

export type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Mobil alt menüde de gösterilir */
  mobile: boolean;
};

export const navItems: NavItem[] = [
  { href: "/panel", label: "Özet", icon: OzetIcon, mobile: true },
  { href: "/akis", label: "Akış", icon: AkisIcon, mobile: true },
  { href: "/islemler", label: "İşlemler", icon: IslemlerIcon, mobile: true },
  { href: "/hesaplar", label: "Hesaplar", icon: WalletIcon, mobile: false },
  { href: "/kategoriler", label: "Kategoriler", icon: TagsIcon, mobile: false },
  { href: "/butceler", label: "Bütçeler", icon: ButcelerIcon, mobile: true },
  { href: "/raporlar", label: "Raporlar", icon: RaporlarIcon, mobile: false },
  { href: "/ayarlar", label: "Ayarlar", icon: AyarlarIcon, mobile: true },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
