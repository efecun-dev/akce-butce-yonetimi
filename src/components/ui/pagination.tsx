import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { buttonClass } from "./button";

type PaginationProps = {
  /** 1'den başlar */
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
};

/** Önceki ve sonraki sayfa; tek sayfa varsa hiç çizilmez */
export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Sayfalar" className="flex items-center justify-between gap-3">
      <PageLink href={page > 1 ? hrefFor(page - 1) : null}>
        <ChevronLeftIcon width={16} height={16} />
        Önceki
      </PageLink>
      <span className="text-muted text-sm tabular-nums">
        Sayfa {page} / {pageCount}
      </span>
      <PageLink href={page < pageCount ? hrefFor(page + 1) : null}>
        Sonraki
        <ChevronRightIcon width={16} height={16} />
      </PageLink>
    </nav>
  );
}

function PageLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const className = buttonClass({ variant: "secondary", size: "sm" });
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <span aria-disabled="true" className={`${className} pointer-events-none opacity-40`}>
      {children}
    </span>
  );
}
