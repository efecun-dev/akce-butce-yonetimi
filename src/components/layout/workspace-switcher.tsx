"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { switchWorkspace } from "@/app/actions/workspaces";
import {
  BuildingIcon,
  CheckIcon,
  ChevronDownIcon,
  HomeHeartIcon,
  PlusIcon,
} from "@/components/icons";
import type { WorkspaceType } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { roleInfo, type Role } from "@/lib/roles";
import { workspaceTypeInfo } from "@/lib/workspace-schema";

export type SwitcherWorkspace = { id: string; name: string; type: WorkspaceType; role: Role };

const typeIcon = { FAMILY: HomeHeartIcon, COMPANY: BuildingIcon } as const;

type Props = {
  workspaces: SwitcherWorkspace[];
  activeId: string;
  /** "sidebar": kenar menüde geniş kutu; "compact": mobil üst çubukta hap */
  variant?: "sidebar" | "compact";
};

/** Çalışma alanı seçici: alanlar arasında geçiş ve yeni alan açma */
export function WorkspaceSwitcher({ workspaces, activeId, variant = "sidebar" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const active = workspaces.find((w) => w.id === activeId) ?? workspaces[0];

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function select(id: string) {
    setOpen(false);
    if (id === active.id) return;
    startTransition(async () => {
      await switchWorkspace(id);
      router.refresh();
    });
  }

  const ActiveIcon = typeIcon[active.type];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Çalışma alanı: ${active.name}. Değiştir`}
        className={cn(
          "border-line bg-surface hover:bg-surface-2 focus-visible:outline-primary flex items-center border text-left transition focus-visible:outline-2",
          variant === "sidebar"
            ? "h-11 w-full justify-between gap-2 rounded-md px-2.5"
            : "h-8 max-w-[11rem] gap-1.5 rounded-full px-3",
          pending && "opacity-60",
        )}
      >
        {variant === "sidebar" ? (
          <>
            <span className="flex min-w-0 items-center gap-2.5">
              <ActiveIcon className="text-muted shrink-0" width={18} height={18} />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="text-muted text-xs">{workspaceTypeInfo[active.type].label}</span>
                <span className="truncate text-sm font-medium">{active.name}</span>
              </span>
            </span>
            <ChevronDownIcon className="text-muted shrink-0" />
          </>
        ) : (
          <>
            <span className="truncate text-sm font-medium">{active.name}</span>
            <ChevronDownIcon className="text-muted shrink-0" width={16} height={16} />
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          className={cn(
            "border-line bg-surface absolute z-40 mt-2 rounded-md border p-1.5 shadow-lg",
            variant === "sidebar" ? "inset-x-0 top-full" : "top-full right-0 w-64",
          )}
        >
          <p className="text-muted px-2.5 pt-1 pb-1.5 text-xs font-medium">Çalışma alanların</p>
          <ul className="flex flex-col gap-0.5">
            {workspaces.map((w) => {
              const Icon = typeIcon[w.type];
              const isActive = w.id === active.id;
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => select(w.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "hover:bg-surface-2 flex min-h-9 w-full items-center gap-2.5 rounded px-2.5 py-1.5 text-left text-sm transition",
                      isActive && "bg-surface-2",
                    )}
                  >
                    <Icon className="text-muted shrink-0" width={18} height={18} />
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span className="truncate font-medium">{w.name}</span>
                      <span className="text-muted text-xs">
                        {workspaceTypeInfo[w.type].label} · {roleInfo[w.role].label}
                      </span>
                    </span>
                    {isActive && (
                      <CheckIcon className="text-primary shrink-0" width={18} height={18} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-line mt-1.5 border-t pt-1.5">
            <Link
              href="/alan/yeni"
              onClick={() => setOpen(false)}
              className="text-text hover:bg-surface-2 h-control flex items-center gap-2.5 rounded px-2.5 text-sm font-medium transition"
            >
              <PlusIcon className="text-muted" width={18} height={18} />
              Yeni çalışma alanı
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Alanlar yüklenirken yer tutucu */
export function WorkspaceSwitcherSkeleton({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "compact";
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "bg-surface-2 animate-pulse",
        variant === "sidebar" ? "h-11 w-full rounded-md" : "h-8 w-28 rounded-full",
      )}
    />
  );
}
