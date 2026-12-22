"use client";

import { useActionState, useState, useTransition } from "react";
import {
  deleteCategory,
  saveCategory,
  setCategoryArchived,
  type CategoryFormState,
} from "@/app/actions/categories";
import type { ActionResult } from "@/app/actions/members";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, ColorPicker, Input, Segmented, Select } from "@/components/ui";
import type { CategorySummary } from "@/lib/categories";
import { isCategoryIconName, type CategoryIconName } from "@/lib/category-icon-names";
import { categoryKindInfo, categoryKinds, type CategoryKindValue } from "@/lib/category-schema";
import { suggestColor } from "@/lib/palette";
import { CategoryIcon } from "./category-icon";
import { IconPicker } from "./icon-picker";

/** Üst kategori olarak seçilebilecekler: arşivde olmayan ana kategoriler */
export type ParentsByKind = Record<CategoryKindValue, CategorySummary[]>;

type CategoryFormProps = {
  /** Verilirse o kategori düzenlenir, verilmezse yeni kategori eklenir */
  category?: CategorySummary;
  /** Yeni kategori bu kategorinin altına eklenir */
  parent?: CategorySummary;
  parents: ParentsByKind;
  onDone: () => void;
};

const kindOptions = categoryKinds.map((value) => ({ value, label: categoryKindInfo[value].label }));

/** Kategori ekleme ve düzenleme formu */
export function CategoryForm({ category, parent, parents, onDone }: CategoryFormProps) {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(
    async (prev, formData) => {
      const next = await saveCategory(prev, formData);
      if (next.ok) onDone();
      return next;
    },
    {},
  );
  const suggest = (k: CategoryKindValue) =>
    suggestColor(
      categoryKindInfo[k].palette,
      parents[k].map((c) => c.color),
    );

  const [kind, setKind] = useState<CategoryKindValue>(category?.kind ?? parent?.kind ?? "EXPENSE");
  const [name, setName] = useState(category?.name ?? "");
  const [parentId, setParentId] = useState(category?.parentId ?? parent?.id ?? "");
  const [ownColor, setOwnColor] = useState(category?.color ?? suggest(kind));
  const [colorTouched, setColorTouched] = useState(Boolean(category));
  const [icon, setIcon] = useState<CategoryIconName>(
    isCategoryIconName(category?.icon) ? category.icon : "etiket",
  );

  const selectedParent = parents[kind].find((c) => c.id === parentId);
  const color = selectedParent?.color ?? ownColor;
  const hasChildren = Boolean(category?.childCount);
  const parentOptions = [
    { value: "", label: "Yok, ana kategori" },
    ...parents[kind]
      .filter((c) => c.id !== category?.id)
      .map((c) => ({
        value: c.id,
        label: c.name,
        icon: <CategoryIcon name={c.icon} size={16} className="text-muted" />,
      })),
  ];

  function chooseKind(next: CategoryKindValue) {
    setKind(next);
    setParentId("");
    if (!colorTouched) setOwnColor(suggest(next));
  }

  return (
    <form action={formAction} className="flex flex-col gap-3.5">
      <FormAlert message={state.errors?.form ?? null} />
      {category && <input type="hidden" name="id" value={category.id} />}

      {category || parent ? (
        <input type="hidden" name="kind" value={kind} />
      ) : (
        <Segmented
          name="kind"
          label="Tür"
          value={kind}
          onValueChange={chooseKind}
          options={kindOptions}
          error={state.errors?.kind}
        />
      )}
      <Input
        id="category-name"
        name="name"
        label="Kategori adı"
        data-autofocus={category ? undefined : true}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={state.errors?.name}
        maxLength={40}
        autoComplete="off"
        required
      />
      <Select
        id="category-parent"
        name="parentId"
        label="Üst kategori"
        value={parentId}
        onValueChange={setParentId}
        options={parentOptions}
        disabled={hasChildren}
        hint={
          hasChildren
            ? "Alt kategorileri olduğu için başka bir kategorinin altına giremez."
            : selectedParent
              ? "Rengini üst kategoriden alır."
              : undefined
        }
        error={state.errors?.parentId}
      />
      {selectedParent ? (
        <input type="hidden" name="color" value={color} />
      ) : (
        <ColorPicker
          key={kind}
          name="color"
          label="Renk"
          value={ownColor}
          onValueChange={(next) => {
            setOwnColor(next);
            setColorTouched(true);
          }}
          options={categoryKindInfo[kind].palette}
          error={state.errors?.color}
        />
      )}
      <IconPicker
        name="icon"
        label="İkon"
        value={icon}
        onValueChange={setIcon}
        color={color}
        error={state.errors?.icon}
      />

      <FormFooter category={category} saving={pending} onDone={onDone} />
    </form>
  );
}

/** Kaydet ve Vazgeç; düzenlemede ayrıca arşivleme ve onaylı silme */
function FormFooter({
  category,
  saving,
  onDone,
}: {
  category?: CategorySummary;
  saving: boolean;
  onDone: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [running, startTransition] = useTransition();
  const busy = saving || running;

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) return onDone();
      setError(result.error);
      setConfirming(false);
    });
  }

  if (category && confirming) {
    return (
      <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
        <p className="min-w-40 flex-1 text-sm">
          {category.childCount > 0
            ? `“${category.name}” ve ${category.childCount} alt kategorisi kalıcı olarak silinsin mi?`
            : `“${category.name}” kalıcı olarak silinsin mi?`}
        </p>
        <Button variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
          Vazgeç
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => run(() => deleteCategory(category.id))}
        >
          Evet, sil
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-1 flex flex-col gap-2">
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {category && (
          <div className="mr-auto -ml-2.5 flex">
            <Button
              variant="ghost"
              className="px-2.5"
              disabled={busy}
              onClick={() => run(() => setCategoryArchived(category.id, true))}
            >
              Arşivle
            </Button>
            {category.canDelete && (
              <Button
                variant="ghost"
                className="px-2.5"
                disabled={busy}
                onClick={() => setConfirming(true)}
              >
                Sil
              </Button>
            )}
          </div>
        )}
        <Button variant="ghost" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={busy}>
          {saving ? "Kaydediliyor…" : category ? "Kaydet" : "Ekle"}
        </Button>
      </div>
    </div>
  );
}
