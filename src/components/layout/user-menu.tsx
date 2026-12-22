"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LogOutIcon } from "@/components/icons";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

function initials(name: string | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toLocaleUpperCase("tr-TR") || "?";
}

function Avatar({ name, image, size }: { name?: string; image?: string | null; size: number }) {
  if (image) {
    // Google profil fotoğrafı; next/image için dış alan adı tanımlamaya gerek kalmasın diye düz img
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      className="bg-surface-2 flex shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/**
 * Oturumdaki kullanıcı ve çıkış menüsü.
 * variant "sidebar": kenar menünün altında tam genişlik; "compact": mobil üst çubukta yalnızca avatar.
 */
export function UserMenu({ variant = "sidebar" }: { variant?: "sidebar" | "compact" }) {
  const { data, isPending } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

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

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    router.replace("/giris");
    router.refresh();
  }

  const user = data?.user;

  if (isPending) {
    return (
      <div
        className={cn("flex items-center gap-3", variant === "sidebar" && "px-2 py-2")}
        aria-hidden="true"
      >
        <span className="bg-surface-2 size-9 animate-pulse rounded-full" />
        {variant === "sidebar" && (
          <span className="flex flex-1 flex-col gap-1.5">
            <span className="bg-surface-2 h-3 w-24 animate-pulse rounded" />
            <span className="bg-surface-2 h-2.5 w-32 animate-pulse rounded" />
          </span>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className={cn("relative", variant === "sidebar" && "min-w-0 flex-1")}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={variant === "compact" ? "Hesap menüsü" : undefined}
        className={cn(
          "focus-visible:outline-primary flex items-center gap-3 rounded-md text-left transition focus-visible:outline-2",
          variant === "sidebar" ? "hover:bg-surface w-full px-2 py-2" : "rounded-full",
        )}
      >
        <Avatar name={user?.name} image={user?.image} size={variant === "sidebar" ? 36 : 32} />
        {variant === "sidebar" && (
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium">{user?.name}</span>
            <span className="text-muted truncate text-xs">{user?.email}</span>
          </span>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          className={cn(
            "border-line bg-surface absolute z-40 rounded-md border p-1.5 shadow-lg",
            // Kenar menüde kullanıcı kutusunun genişliğinde açılır, menünün dışına taşmaz
            variant === "sidebar" ? "inset-x-0 bottom-full mb-2" : "top-full right-0 mt-2 w-60",
          )}
        >
          {variant === "compact" && (
            <div className="border-line mb-1 border-b px-2.5 pt-1.5 pb-2.5 leading-tight">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="text-muted truncate text-xs">{user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="text-text hover:bg-surface-2 flex h-10 w-full items-center gap-2.5 rounded px-2.5 text-sm font-medium transition"
          >
            <LogOutIcon width={18} height={18} className="text-muted" />
            {signingOut ? "Çıkış yapılıyor…" : "Çıkış yap"}
          </button>
        </div>
      )}
    </div>
  );
}
