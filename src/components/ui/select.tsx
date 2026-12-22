"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { controlClass, describedBy, Field } from "./field";

export type SelectOption = {
  value: string;
  label: string;
  /** Seçeneğin altında küçük açıklama */
  description?: string;
  icon?: ReactNode;
};

type SelectBaseProps = {
  options: SelectOption[];
  /** Verilirse bileşen dışarıdan yönetilir */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Form gönderilirken kullanılacak alan adı */
  name?: string;
  placeholder?: string;
  disabled?: boolean;
};

type SelectControlProps = SelectBaseProps & {
  id?: string;
  size?: "sm" | "md";
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const GAP = 4;
const EDGE = 8;
const MAX_HEIGHT = 300;
const TYPEAHEAD_MS = 600;

/**
 * Akçe'nin kendi seçim kutusu (tarayıcının <select> menüsü yerine).
 * Klavye: ok tuşları, Home/End, Enter/Boşluk, Esc ve harf yazarak arama.
 * Menü üst katmanda (popover) açılır; kart ya da pencere içinde kesilmez.
 */
export function SelectControl({
  id,
  options,
  value,
  defaultValue = "",
  onValueChange,
  name,
  placeholder = "Seç",
  disabled,
  size = "md",
  className,
  ...aria
}: SelectControlProps) {
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const current = value ?? inner;
  const selectedIndex = options.findIndex((o) => o.value === current);
  const selected = options[selectedIndex];

  function show() {
    if (disabled || options.length === 0) return;
    setActive(Math.max(selectedIndex, 0));
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    setOpen(false);
    if (!option || option.value === current) return;
    if (value === undefined) setInner(option.value);
    onValueChange?.(option.value);
  }

  // Menüyü üst katmanda açar ve düğmenin altına (yer yoksa üstüne) yerleştirir
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const list = listRef.current;
    if (!open || !trigger || !list) return;

    function place() {
      if (!trigger || !list) return;
      const rect = trigger.getBoundingClientRect();
      list.style.minWidth = `${rect.width}px`;
      list.style.maxHeight = `${MAX_HEIGHT}px`;
      const below = window.innerHeight - rect.bottom - GAP - EDGE;
      const above = rect.top - GAP - EDGE;
      const wanted = Math.min(list.scrollHeight + 2, MAX_HEIGHT);
      const up = below < wanted && above > below;
      const height = Math.min(wanted, up ? above : below);
      const left = Math.min(rect.left, window.innerWidth - list.offsetWidth - EDGE);
      list.style.maxHeight = `${height}px`;
      list.style.left = `${Math.max(left, EDGE)}px`;
      list.style.top = `${up ? rect.top - GAP - height : rect.bottom + GAP}px`;
    }

    list.showPopover();
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [open, active]);

  /** Harf yazınca o harflerle başlayan seçeneği bulur */
  function typeahead(key: string) {
    const now = Date.now();
    const lower = (s: string) => s.toLocaleLowerCase("tr-TR");
    const text = lower(now - typed.current.at > TYPEAHEAD_MS ? key : typed.current.text + key);
    typed.current = { text, at: now };
    // Tek harfte sıradaki eşleşmeye geçer; devamı yazılınca bulunduğu yerden arar
    const from = open ? active + (text.length === 1 ? 1 : 0) : selectedIndex + 1;
    for (let step = 0; step < options.length; step++) {
      const index = (from + step) % options.length;
      if (lower(options[index].label).startsWith(text)) return index;
    }
    return -1;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    const last = options.length - 1;
    const isChar = key.length === 1 && key !== " " && !event.ctrlKey && !event.metaKey;

    if (isChar) {
      event.preventDefault();
      // Menü kapalıyken yazılan ilk harf yeni bir arama başlatır
      if (!open) typed.current = { text: "", at: 0 };
      const index = typeahead(key);
      if (!open) show();
      if (index >= 0) setActive(index);
      return;
    }
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (key === "Tab") {
      choose(active);
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (key in moves) {
      event.preventDefault();
      setActive(moves[key]);
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (key === "Escape") {
      // Yalnızca menüyü kapatır; içinde bulunduğu pencere açık kalır
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
        className={cn(
          controlClass,
          "hover:bg-surface-2 flex items-center justify-between gap-2 text-left",
          open && "border-primary",
          size === "sm" && "h-control-sm bg-surface-2 hover:bg-surface text-xs font-medium",
          className,
        )}
        {...aria}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.icon}
          <span className={cn("truncate", !selected && "text-muted/70")}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDownIcon
          width={size === "sm" ? 14 : 16}
          height={size === "sm" ? 14 : 16}
          className={cn("text-muted shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          id={listId}
          popover="manual"
          role="listbox"
          // Seçenek tıklanırken odak düğmede kalsın
          onMouseDown={(e) => e.preventDefault()}
          className="border-line bg-surface text-text fixed inset-auto m-0 w-max max-w-[min(20rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-md border p-1 shadow-lg"
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={option.value}
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                onPointerMove={() => index !== active && setActive(index)}
                onClick={() => choose(index)}
                className={cn(
                  "min-h-control-sm flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-sm",
                  index === active && "bg-surface-2",
                )}
              >
                {option.icon}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn("truncate", isSelected && "font-medium")}>
                    {option.label}
                  </span>
                  {option.description && (
                    <span className="text-muted text-xs">{option.description}</span>
                  )}
                </span>
                <CheckIcon
                  width={16}
                  height={16}
                  className={cn("text-primary shrink-0", !isSelected && "invisible")}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export type SelectProps = SelectBaseProps & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
};

/** Etiketli seçim alanı */
export function Select({ id, label, hint, error, className, ...props }: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <SelectControl
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...props}
      />
    </Field>
  );
}
