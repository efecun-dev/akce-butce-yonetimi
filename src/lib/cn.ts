import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Özel tokenlarımızı tailwind-merge'e tanıtır, böylece text-amount gibi sınıflar renklerle çakışmaz
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ["control-sm", "control", "control-lg", "field-label"],
    },
    classGroups: {
      "font-size": [{ text: ["amount", "amount-lg"] }],
    },
  },
});

/** Koşullu sınıfları birleştirir ve çakışan Tailwind sınıflarında sonuncuyu tutar. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
