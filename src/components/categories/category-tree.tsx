"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import type { CategoryNode, CategorySummary } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { CategoryDialog, type CategoryTarget } from "./category-dialog";
import type { ParentsByKind } from "./category-form";
import { CategoryBadge, CategoryIcon } from "./category-icon";

type CategoryTreeProps = {
  categories: CategoryNode[];
  parents: ParentsByKind;
  canEdit: boolean;
};

/** Ana kategoriler satır, alt kategoriler etiket olarak; yetkisi olan tıklayıp düzenler */
export function CategoryTree({ categories, parents, canEdit }: CategoryTreeProps) {
  const [target, setTarget] = useState<CategoryTarget | null>(null);

  return (
    <>
      <ul className="divide-line flex flex-col divide-y">
        {categories.map((category) => (
          <li
            key={category.id}
            className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
          >
            <CategoryBadge icon={category.icon} color={category.color} />
            <span className="truncate text-sm font-medium">{category.name}</span>
            {canEdit && (
              <div className="flex gap-0.5">
                <Button
                  size="sm"
                  variant="ghost"
                  className="w-control-sm px-0"
                  title="Alt kategori ekle"
                  aria-label={`${category.name} altına kategori ekle`}
                  onClick={() => setTarget({ parent: category })}
                >
                  <PlusIcon width={16} height={16} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${category.name} kategorisini düzenle`}
                  onClick={() => setTarget({ category })}
                >
                  Düzenle
                </Button>
              </div>
            )}
            {category.children.length > 0 && (
              <ul className="col-span-2 col-start-2 flex flex-wrap gap-1.5">
                {category.children.map((child) => (
                  <li key={child.id} className="flex max-w-full">
                    <ChildChip
                      category={child}
                      onEdit={canEdit ? () => setTarget({ category: child }) : undefined}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <CategoryDialog target={target} parents={parents} onClose={() => setTarget(null)} />
      )}
    </>
  );
}

function ChildChip({ category, onEdit }: { category: CategorySummary; onEdit?: () => void }) {
  const className =
    "border-line text-muted flex h-6 min-w-0 items-center gap-1.5 rounded-full border px-2 text-xs";
  const content = (
    <>
      <CategoryIcon name={category.icon} size={13} />
      <span className="truncate">{category.name}</span>
    </>
  );

  if (!onEdit) return <span className={className}>{content}</span>;
  return (
    <button
      type="button"
      onClick={onEdit}
      title="Düzenle"
      aria-label={`${category.name} kategorisini düzenle`}
      className={cn(
        className,
        "hover:bg-surface-2 hover:text-text focus-visible:outline-primary pointer-coarse:h-control-sm transition focus-visible:outline-2 focus-visible:outline-offset-1 pointer-coarse:px-3",
      )}
    >
      {content}
    </button>
  );
}
