import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { listCategories, type CategoryNode } from "@/lib/categories";
import { categoryKindInfo } from "@/lib/category-schema";
import { can } from "@/lib/roles";
import { workspaceTypeInfo } from "@/lib/workspace-schema";
import { getWorkspaceContext } from "@/lib/workspaces";
import { AddDefaultsButton } from "./add-defaults-button";
import { ArchivedCategories } from "./archived-categories";
import type { ParentsByKind } from "./category-form";
import { CategoryTree } from "./category-tree";
import { NewCategoryButton } from "./new-category-button";

async function getCategoryData() {
  const { active } = await getWorkspaceContext();
  const { income, expense, archived } = await listCategories(active.id);
  const parents: ParentsByKind = { INCOME: income, EXPENSE: expense };
  return {
    active,
    income,
    expense,
    archived,
    parents,
    canEdit: can(active.role, "settings:write"),
  };
}

/** Yetkisi olana sayfa başlığındaki "Kategori ekle" düğmesi */
export async function NewCategorySlot() {
  const { parents, canEdit } = await getCategoryData();
  return canEdit ? <NewCategoryButton parents={parents} /> : null;
}

/** Etkin alanın gelir ve gider kategorileri */
export async function CategoriesView() {
  const { active, income, expense, archived, parents, canEdit } = await getCategoryData();

  if (income.length + expense.length + archived.length === 0) {
    const label = workspaceTypeInfo[active.type].label.toLocaleLowerCase("tr-TR");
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

  const cards = [
    { title: categoryKindInfo.EXPENSE.plural, categories: expense },
    { title: categoryKindInfo.INCOME.plural, categories: income },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {cards.map(({ title, categories }) => (
          <Card key={title}>
            <CardHeader>
              <div>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{countText(categories)}</CardDescription>
              </div>
            </CardHeader>
            <CategoryTree categories={categories} parents={parents} canEdit={canEdit} />
          </Card>
        ))}
      </div>

      {archived.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Arşiv</CardTitle>
              <CardDescription>Yeni işlemlerde seçilemez, geçmişi durur</CardDescription>
            </div>
          </CardHeader>
          <ArchivedCategories categories={archived} canEdit={canEdit} />
        </Card>
      )}
    </div>
  );
}

function countText(categories: CategoryNode[]) {
  if (categories.length === 0) return "Henüz kategori yok";
  const children = categories.reduce((total, c) => total + c.children.length, 0);
  return `${categories.length} kategori${children > 0 ? `, ${children} alt kategori` : ""}`;
}

export function CategoriesSkeleton() {
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2" aria-hidden="true">
      <div className="border-line bg-surface h-96 animate-pulse rounded-lg border" />
      <div className="border-line bg-surface h-64 animate-pulse rounded-lg border" />
    </div>
  );
}
