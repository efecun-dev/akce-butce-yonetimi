"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createWorkspace, type CreateWorkspaceState } from "@/app/actions/workspaces";
import { FormAlert } from "@/components/auth/form-alert";
import { BuildingIcon, HomeHeartIcon } from "@/components/icons";
import { Button, Input } from "@/components/ui";
import { cn } from "@/lib/cn";
import { workspaceTypeInfo, workspaceTypes } from "@/lib/workspace-schema";

const typeIcon = { FAMILY: HomeHeartIcon, COMPANY: BuildingIcon } as const;
type WorkspaceTypeValue = (typeof workspaceTypes)[number];

export function CreateWorkspaceForm() {
  const [state, formAction, pending] = useActionState<CreateWorkspaceState, FormData>(
    createWorkspace,
    {},
  );
  const [type, setType] = useState<WorkspaceTypeValue>(
    (state.values?.type as WorkspaceTypeValue) || "FAMILY",
  );
  // Kullanıcı adı elle değiştirmediyse, tür değişince önerilen ad da değişir
  const [name, setName] = useState(state.values?.name ?? workspaceTypeInfo.FAMILY.suggestedName);
  const [nameTouched, setNameTouched] = useState(Boolean(state.values?.name));

  function chooseType(next: WorkspaceTypeValue) {
    setType(next);
    if (!nameTouched) setName(workspaceTypeInfo[next].suggestedName);
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormAlert message={state.errors?.form ?? null} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Tür</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {workspaceTypes.map((value) => {
            const info = workspaceTypeInfo[value];
            const Icon = typeIcon[value];
            const checked = type === value;
            return (
              <label
                key={value}
                className={cn(
                  "border-line bg-surface hover:bg-surface-2 flex cursor-pointer gap-2.5 rounded-md border p-3 transition",
                  "has-[:focus-visible]:outline-primary has-[:focus-visible]:outline-2",
                  checked && "border-primary bg-surface-2",
                )}
              >
                <input
                  type="radio"
                  name="type"
                  value={value}
                  checked={checked}
                  onChange={() => chooseType(value)}
                  className="sr-only"
                />
                <Icon
                  className={cn("mt-0.5 shrink-0", checked ? "text-primary" : "text-muted")}
                  width={18}
                  height={18}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{info.label}</span>
                  <span className="text-muted text-xs leading-snug">{info.description}</span>
                </span>
              </label>
            );
          })}
        </div>
        {state.errors?.type && <p className="text-error text-xs">{state.errors.type}</p>}
      </fieldset>

      <Input
        id="name"
        name="name"
        label="Alanın adı"
        hint="Örneğin: Ev bütçesi, Yılmaz ailesi, Akçe Yazılım"
        error={state.errors?.name}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setNameTouched(true);
        }}
        maxLength={60}
        required
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/panel"
          className="text-muted hover:text-text h-control flex items-center justify-center rounded-md px-3.5 text-sm font-semibold transition"
        >
          Vazgeç
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Oluşturuluyor…" : "Alanı oluştur"}
        </Button>
      </div>
    </form>
  );
}
