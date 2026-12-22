import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { listCategories, type CategoryNode } from "@/lib/categories";
import { can } from "@/lib/roles";
import { workspaceTypeInfo } from "@/lib/workspace-schema";
import { getWorkspaceContext } from "@/lib/workspaces";
import { AddDefaultsButton } from "./add-defaults-button";
import { CategoryBadge, categoryIcon } from "./category-icon";

/** Etkin alanın gelir ve gider kategorileri */
export async function CategoriesView() {
  const { active } = await getWorkspaceContext();
  const { income, expense } = await listCategories(active.id);

  if (income.length + expense.length === 0) {
    const label = workspaceTypeInfo[active.type].label.toLocaleLowerCase("tr-TR");
    const canEdit = can(active.role, "settings:write");
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">Henüz kategori yok</p>
        <p className="text-muted max-w-sm text-sm">
          {canEdit
            ? `Bir ${label} alanında en çok kullanılan gelir ve gider kategorilerini tek seferde ekleyebilirsin.`
            : "Alanın sahibi ya da yöneticisi kategori eklediğinde burada görünecek."}
        </p>
        {canEdit && <AddDefaultsButton />}
      </Card>
    );
  }

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <CategoryCard title="Giderler" categories={expense} />
      <CategoryCard title="Gelirler" categories={income} />
    </div>
  );
}

function CategoryCard({ title, categories }: { title: string; categories: CategoryNode[] }) {
  const childCount = categories.reduce((total, c) => total + c.children.length, 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {categories.length} kategori{childCount > 0 && `, ${childCount} alt kategori`}
          </CardDescription>
        </div>
      </CardHeader>
      <ul className="divide-line flex flex-col divide-y">
        {categories.map((category) => (
          <li key={category.id} className="flex gap-3 py-2 first:pt-0 last:pb-0">
            <CategoryBadge icon={category.icon} color={category.color} />
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
              <span className="truncate text-sm font-medium">{category.name}</span>
              {category.children.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {category.children.map((child) => {
                    const Icon = categoryIcon(child.icon);
                    return (
                      <li
                        key={child.id}
                        className="border-line text-muted flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs"
                      >
                        <Icon aria-hidden="true" width={13} height={13} strokeWidth={1.8} />
                        {child.name}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function CategoriesSkeleton() {
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2" aria-hidden="true">
      <div className="border-line bg-surface h-96 animate-pulse rounded-lg border" />
      <div className="border-line bg-surface h-64 animate-pulse rounded-lg border" />
    </div>
  );
}
