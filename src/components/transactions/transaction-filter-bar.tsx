"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { accountTypeIcon } from "@/components/accounts/account-type-icon";
import { CategoryIcon } from "@/components/categories/category-icon";
import { CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import { Button, DatePicker, SelectControl, type SelectOption } from "@/components/ui";
import { controlClass } from "@/components/ui/field";
import { todayKey, type DateKey } from "@/lib/calendar";
import { cn } from "@/lib/cn";
import {
  countFilters,
  filtersHref,
  periodRange,
  periods,
  SEARCH_MAX,
  typeParams,
  type Period,
  type TransactionFilters,
} from "@/lib/transaction-filters";
import type { FilterOptions } from "@/lib/transaction-list";
import { maxDate, MIN_DATE } from "@/lib/transaction-schema";

const SEARCH_DELAY_MS = 300;

const periodOptions: SelectOption[] = [
  { value: "", label: "Tüm tarihler" },
  ...Object.entries(periods).map(([value, label]) => ({ value, label })),
];
const typeOptions: SelectOption[] = [
  { value: "", label: "Tüm türler" },
  ...Object.values(typeParams).map(({ value, label }) => ({ value, label })),
];
const kindLabels = { EXPENSE: "Giderler", INCOME: "Gelirler" };
const archivable = (name: string, isArchived: boolean) => (isArchived ? `${name} (arşiv)` : name);

type TransactionFilterBarProps = {
  /** Adresten okunan, sunucunun uyguladığı filtreler */
  filters: TransactionFilters;
  options: FilterOptions;
  /** Süzülen liste; yeni sonuç gelene kadar soluk durur */
  children: ReactNode;
};

/** Arama ve filtreler. Her değişiklik adrese yazılır, listeyi sunucu yeniden getirir. */
export function TransactionFilterBar({ filters, options, children }: TransactionFilterBarProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Seçilen değer, sunucunun yanıtı beklenmeden kutuda görünür
  const [current, setCurrent] = useOptimistic(filters);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState(filters.search);
  const [sent, setSent] = useState(filters.search);
  const [seen, setSeen] = useState(filters.search);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Arama buradan değil de geri düğmesinden ya da "temizle"den değiştiyse kutu ona uyar;
  // kendi gönderdiğimiz arama dönerken yazılmaya devam edilen metin silinmez
  if (filters.search !== seen) {
    setSeen(filters.search);
    if (filters.search !== sent) {
      setSent(filters.search);
      setText(filters.search);
    }
  }

  // Sayfadan çıkılırsa bekleyen arama kullanıcıyı geri getirmesin
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(change: Partial<TransactionFilters>) {
    clearTimeout(timer.current);
    const next = { ...current, search: text.trim(), ...change, page: 1 };
    const href = filtersHref(next);
    if (href === filtersHref({ ...current, page: 1 })) return;
    setSent(next.search);
    startTransition(() => {
      setCurrent(next);
      router.replace(href, { scroll: false });
    });
  }

  function handleSearch(value: string) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ search: value.trim() }), SEARCH_DELAY_MS);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    apply({});
  }

  function handlePeriod(value: string) {
    const period = (value || null) as Period | null;
    if (period !== "ozel") return apply({ period, from: null, to: null });
    // Tarih aralığı, o an seçili dönemin günleriyle başlar
    const today = todayKey();
    const range = periodRange(current) ?? { from: `${today.slice(0, 7)}-01`, to: today };
    apply({ period, ...range });
  }

  /** Başlangıç bitişten sonraya alınırsa (ya da tersi) öteki uç da o güne gelir */
  function handleDay(end: "from" | "to", day: DateKey) {
    const other = end === "from" ? "to" : "from";
    const crossed = end === "from" ? day > (current.to ?? day) : day < (current.from ?? day);
    apply({ [end]: day, ...(crossed && { [other]: day }) });
  }

  function handleType(value: string) {
    const type = (value || null) as TransactionFilters["type"];
    const category = options.categories.find((c) => c.id === current.categoryId);
    const keepCategory = !type || category?.kind === type;
    apply({ type, categoryId: keepCategory ? current.categoryId : null });
  }

  const accountOptions: SelectOption[] = [
    { value: "", label: "Tüm hesaplar" },
    ...options.accounts.map((a) => {
      const Icon = accountTypeIcon[a.type];
      return {
        value: a.id,
        label: archivable(a.name, a.isArchived),
        icon: <Icon width={16} height={16} className="text-muted shrink-0" />,
      };
    }),
  ];
  const categoryOptions: SelectOption[] = [
    { value: "", label: "Tüm kategoriler" },
    ...options.categories
      .filter((c) => !current.type || c.kind === current.type)
      .map((c) => ({
        value: c.id,
        label: archivable(c.name, c.isArchived),
        parentLabel: c.parentName ?? undefined,
        group: current.type ? undefined : kindLabels[c.kind],
        icon: <CategoryIcon name={c.icon} size={16} color={c.color} />,
      })),
  ];

  const activeCount = countFilters(current);
  const activeClass = (isActive: boolean) => cn(isActive && "border-primary/60");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 xl:flex-row">
        <form role="search" onSubmit={handleSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <SearchIcon
              width={16}
              height={16}
              className="text-muted pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
            />
            <input
              id="transaction-search"
              // type="search" tarayıcının kendi silme düğmesini çizer
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={SEARCH_MAX}
              aria-label="İşlemlerde ara"
              placeholder="Açıklama, kategori, tutar"
              value={text}
              onChange={(e) => handleSearch(e.target.value)}
              className={cn(controlClass, "px-8.5")}
            />
            {text && (
              <button
                type="button"
                aria-label="Aramayı temizle"
                onClick={() => {
                  setText("");
                  apply({ search: "" });
                }}
                className="text-muted hover:text-text focus-visible:outline-primary absolute inset-y-0 right-0 flex w-8 items-center justify-center rounded-md transition focus-visible:outline-2"
              >
                <CloseIcon width={14} height={14} />
              </button>
            )}
          </div>
          <Button
            variant="secondary"
            aria-expanded={expanded}
            aria-controls="transaction-filters"
            onClick={() => setExpanded((v) => !v)}
            className={cn("md:hidden", activeClass(activeCount > 0))}
          >
            <FilterIcon width={16} height={16} />
            Filtre{activeCount > 0 && ` (${activeCount})`}
          </Button>
        </form>
        <div
          id="transaction-filters"
          className={cn(
            "grid-cols-2 gap-2 md:grid lg:grid-cols-4 xl:grid-cols-[repeat(4,9.75rem)]",
            expanded ? "grid" : "hidden",
          )}
        >
          <SelectControl
            id="filter-period"
            aria-label="Dönem"
            options={periodOptions}
            value={current.period ?? ""}
            onValueChange={handlePeriod}
            className={activeClass(current.period !== null)}
          />
          <SelectControl
            id="filter-type"
            aria-label="Tür"
            options={typeOptions}
            value={current.type ?? ""}
            onValueChange={handleType}
            className={activeClass(current.type !== null)}
          />
          <SelectControl
            id="filter-account"
            aria-label="Hesap"
            options={accountOptions}
            value={current.accountId ?? ""}
            onValueChange={(id) => apply({ accountId: id || null })}
            className={activeClass(current.accountId !== null)}
          />
          <SelectControl
            id="filter-category"
            aria-label="Kategori"
            options={categoryOptions}
            value={current.categoryId ?? ""}
            onValueChange={(id) => apply({ categoryId: id || null })}
            // Transferin kategorisi yoktur
            disabled={current.type === "TRANSFER"}
            className={activeClass(current.categoryId !== null)}
          />
        </div>
      </div>

      {current.period === "ozel" && current.from && current.to && (
        <div className="grid grid-cols-2 gap-2 sm:max-w-xs">
          <DatePicker
            id="filter-from"
            label="Başlangıç"
            value={current.from}
            onValueChange={(day) => handleDay("from", day)}
            min={MIN_DATE}
            max={maxDate()}
            className="min-w-0"
          />
          <DatePicker
            id="filter-to"
            label="Bitiş"
            value={current.to}
            onValueChange={(day) => handleDay("to", day)}
            min={MIN_DATE}
            max={maxDate()}
            className="min-w-0"
          />
        </div>
      )}

      <div
        aria-busy={pending}
        className={cn("transition-opacity", pending && "opacity-50 delay-150")}
      >
        {children}
      </div>
    </div>
  );
}
