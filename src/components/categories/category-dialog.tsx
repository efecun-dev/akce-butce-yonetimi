"use client";

import { Dialog } from "@/components/ui";
import type { CategorySummary } from "@/lib/categories";
import { CategoryForm, type ParentsByKind } from "./category-form";

/** Pencerenin ne için açıldığı: düzenleme, alt kategori ekleme ya da boş form */
export type CategoryTarget = { category?: CategorySummary; parent?: CategorySummary };

type CategoryDialogProps = {
  /** null ise pencere kapalıdır */
  target: CategoryTarget | null;
  parents: ParentsByKind;
  onClose: () => void;
};

export function CategoryDialog({ target, parents, onClose }: CategoryDialogProps) {
  const title = target?.category
    ? "Kategoriyi düzenle"
    : target?.parent
      ? "Alt kategori ekle"
      : "Kategori ekle";
  return (
    <Dialog open={target !== null} onClose={onClose} title={title}>
      <CategoryForm {...target} parents={parents} onDone={onClose} />
    </Dialog>
  );
}
