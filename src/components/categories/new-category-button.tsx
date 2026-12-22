"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { CategoryDialog } from "./category-dialog";
import type { ParentsByKind } from "./category-form";

/** "Kategori ekle" düğmesi ve açtığı pencere */
export function NewCategoryButton({ parents }: { parents: ParentsByKind }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon width={16} height={16} />
        Kategori ekle
      </Button>
      <CategoryDialog target={open ? {} : null} parents={parents} onClose={() => setOpen(false)} />
    </>
  );
}
