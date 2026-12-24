/** Seçeneklerde arşivdeki hesap ve kategoriler ayırt edilsin: "Eski kart (arşiv)" */
export function withArchiveLabel({ name, isArchived }: { name: string; isArchived: boolean }) {
  return isArchived ? `${name} (arşiv)` : name;
}
