"use client";

import { useState, useTransition } from "react";
import { deleteCategory, setCategoryArchived } from "@/app/actions/categories";
import type { ActionResult } from "@/app/actions/members";
import { Button } from "@/components/ui";
import type { ArchivedCategory } from "@/lib/categories";
import { categoryKindInfo } from "@/lib/category-schema";
import { cn } from "@/lib/cn";
import { CategoryBadge } from "./category-icon";

/** Arşivdeki kategoriler; yetkisi olan geri alır, kullanılmamış olanı siler */
export function ArchivedCategories({
  categories,
  canEdit,
}: {
  categories: ArchivedCategory[];
  canEdit: boolean;
}) {
  return (
    <ul className="divide-line flex flex-col divide-y">
      {categories.map((category) => (
        <ArchivedItem key={category.id} category={category} canEdit={canEdit} />
      ))}
    </ul>
  );
}

function ArchivedItem({ category, canEdit }: { category: ArchivedCategory; canEdit: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { id, name, childCount } = category;
  const detail = [
    categoryKindInfo[category.kind].label,
    category.parentName && `${category.parentName} altında`,
    childCount > 0 && `${childCount} alt kategori`,
  ].filter(Boolean);

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
      setConfirming(false);
    });
  }

  return (
    <li className={cn("flex flex-col gap-1.5 py-2 first:pt-0 last:pb-0", pending && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <CategoryBadge icon={category.icon} color={null} />
        <div className="flex min-w-32 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="text-muted text-xs">{detail.join(" · ")}</span>
        </div>
        {canEdit && (
          <div className="ml-auto flex gap-1">
            {confirming ? (
              <>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={pending}
                  onClick={() => run(() => deleteCategory(id))}
                >
                  Evet, sil
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Vazgeç
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  aria-label={`${name} kategorisini arşivden çıkar`}
                  onClick={() => run(() => setCategoryArchived(id, false))}
                >
                  Arşivden çıkar
                </Button>
                {category.canDelete && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`${name} kategorisini sil`}
                    onClick={() => setConfirming(true)}
                  >
                    Sil
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}
    </li>
  );
}
