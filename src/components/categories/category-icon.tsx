import { createElement } from "react";
import {
  Baby,
  Banknote,
  Bed,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calculator,
  Car,
  Clapperboard,
  Cloud,
  Coffee,
  CreditCard,
  Droplet,
  Dumbbell,
  Ellipsis,
  Flame,
  Fuel,
  Gift,
  GraduationCap,
  Handshake,
  HeartPulse,
  House,
  KeyRound,
  Landmark,
  Laptop,
  Megaphone,
  Music,
  Package,
  PawPrint,
  Percent,
  Plane,
  Printer,
  ReceiptText,
  Repeat,
  Scissors,
  ShieldCheck,
  Shirt,
  ShoppingCart,
  Smartphone,
  Store,
  Tag,
  Trees,
  TrendingUp,
  Truck,
  Users,
  UtensilsCrossed,
  Coins,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { IconBadge, iconTint } from "@/components/ui";
import { cn } from "@/lib/cn";
import { isCategoryIconName, type CategoryIconName } from "@/lib/category-icon-names";

export const categoryIcons: Record<CategoryIconName, LucideIcon> = {
  maas: Banknote,
  is: Briefcase,
  bilgisayar: Laptop,
  anahtar: KeyRound,
  yatirim: TrendingUp,
  para: Coins,
  ev: House,
  yatak: Bed,
  alet: Wrench,
  market: ShoppingCart,
  fatura: ReceiptText,
  elektrik: Zap,
  su: Droplet,
  dogalgaz: Flame,
  internet: Wifi,
  telefon: Smartphone,
  araba: Car,
  yakit: Fuel,
  otobus: Bus,
  yemek: UtensilsCrossed,
  kahve: Coffee,
  egitim: GraduationCap,
  kitap: BookOpen,
  saglik: HeartPulse,
  spor: Dumbbell,
  giyim: Shirt,
  bakim: Scissors,
  eglence: Clapperboard,
  muzik: Music,
  cocuk: Baby,
  evcil: PawPrint,
  hediye: Gift,
  doga: Trees,
  banka: Landmark,
  kart: CreditCard,
  magaza: Store,
  paket: Package,
  anlasma: Handshake,
  abonelik: Repeat,
  ekip: Users,
  kargo: Truck,
  reklam: Megaphone,
  bulut: Cloud,
  "hesap-makinesi": Calculator,
  ucak: Plane,
  bina: Building2,
  yazici: Printer,
  yuzde: Percent,
  sigorta: ShieldCheck,
  etiket: Tag,
  diger: Ellipsis,
};

/** Kategorinin ikonu; kayıtlı ad yoksa ya da tanınmıyorsa etiket ikonu */
function categoryIcon(name: string | null | undefined): LucideIcon {
  return isCategoryIconName(name) ? categoryIcons[name] : Tag;
}

type CategoryIconProps = {
  name: string | null;
  size: number;
  /** Verilirse ikon kategorinin rengiyle çizilir */
  color?: string | null;
  className?: string;
};

export function CategoryIcon({ name, size, color, className }: CategoryIconProps) {
  return createElement(categoryIcon(name), {
    "aria-hidden": true,
    width: size,
    height: size,
    strokeWidth: 1.8,
    className: cn("shrink-0", className),
    style: color ? { color: iconTint(color).color } : undefined,
  });
}

/** Kategorinin rengiyle boyanmış ikon kutusu */
export function CategoryBadge({ icon, color }: { icon: string | null; color: string | null }) {
  return <IconBadge icon={categoryIcon(icon)} color={color} />;
}
