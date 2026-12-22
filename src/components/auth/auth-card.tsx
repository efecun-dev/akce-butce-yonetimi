import type { ReactNode } from "react";
import { Card } from "@/components/ui";

/** Başlık, açıklama ve form için kart */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-1">
        <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted text-sm">{description}</p>
      </div>
      {children}
    </Card>
  );
}

/** useSearchParams yüklenirken formun yerini tutan iskelet */
export function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="bg-surface-2 h-control animate-pulse rounded-md" />
      <div className="bg-surface-2 h-control animate-pulse rounded-md" />
      <div className="bg-surface-2 h-control animate-pulse rounded-md" />
    </div>
  );
}
