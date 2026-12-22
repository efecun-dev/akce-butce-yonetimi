type ColorOption = { value: string; label: string };

/** Hesap ve gider kategorisi renkleri (globals.css'teki grafik paletiyle aynı) */
export const colorPalette: readonly ColorOption[] = [
  { value: "#6CA6F5", label: "Mavi" },
  { value: "#5CC8D6", label: "Turkuaz" },
  { value: "#3DDC97", label: "Yeşil" },
  { value: "#F5C451", label: "Sarı" },
  { value: "#F2A06B", label: "Turuncu" },
  { value: "#F47C7C", label: "Kırmızı" },
  { value: "#E58BC8", label: "Pembe" },
  { value: "#A78BFA", label: "Mor" },
  { value: "#7D838B", label: "Gri" },
];

/** Gelirler akış ekranında yeşilin tonlarıyla çizilir */
export const incomePalette: readonly ColorOption[] = [
  { value: "#8BEFB5", label: "Açık yeşil" },
  { value: "#3DDC97", label: "Yeşil" },
  { value: "#1FC488", label: "Canlı yeşil" },
  { value: "#12A472", label: "Orta yeşil" },
  { value: "#0E8F63", label: "Koyu yeşil" },
  { value: "#5CC8D6", label: "Turkuaz" },
  { value: "#6CA6F5", label: "Mavi" },
  { value: "#F5C451", label: "Sarı" },
  { value: "#7D838B", label: "Gri" },
];

/** Paletten, kullanılanlar arasında en az geçen ilk rengi önerir */
export function suggestColor(palette: readonly ColorOption[], used: (string | null)[]) {
  const count = (value: string) => used.filter((c) => c?.toUpperCase() === value).length;
  return palette.reduce((best, option) => (count(option.value) < count(best.value) ? option : best))
    .value;
}
