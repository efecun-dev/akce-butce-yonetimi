"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import {
  addDays,
  addMonths,
  monthGrid,
  todayKey,
  weekdayIndex,
  type DateKey,
} from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { formatDate, formatDayLabel, formatMonth } from "@/lib/format";
import { controlClass, describedBy, Field } from "./field";
import { usePopover } from "./use-popover";

type DatePickerProps = {
  id: string;
  label: string;
  name?: string;
  /** "2026-12-24" */
  value: DateKey;
  onValueChange: (value: DateKey) => void;
  min: DateKey;
  max: DateKey;
  hint?: string;
  error?: string;
  className?: string;
};

const weekdays = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** "Bugün", "Dün" ya da "22 Ara 2026" */
function shortLabel(value: DateKey) {
  const label = formatDayLabel(value);
  return label === "Bugün" || label === "Dün" ? label : formatDate(value);
}

/**
 * Akçe'nin kendi tarih seçicisi (tarayıcının takvimi yerine).
 * Klavye: ok tuşları gün, PageUp/PageDown ay, Home/End hafta başı ve sonu, Esc kapatır.
 */
export function DatePicker({
  id,
  label,
  name,
  value,
  onValueChange,
  min,
  max,
  hint,
  error,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  /** Takvimde üzerinde durulan gün; gösterilen ayı da belirler */
  const [cursor, setCursor] = useState(value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const monthId = useId();
  const month = cursor.slice(0, 7);
  const today = todayKey();

  usePopover({ open, triggerRef, popoverRef, maxHeight: 420 });

  // Klavyeyle ya da açılışta günü odakla; ay düğmelerine basınca odak düğmede kalsın
  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    popoverRef.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus();
  }, [open, cursor]);

  const clamp = (day: DateKey) => (day < min ? min : day > max ? max : day);

  function show() {
    moveFocus.current = true;
    setCursor(clamp(value));
    setOpen(true);
  }

  function choose(day: DateKey) {
    setOpen(false);
    triggerRef.current?.focus();
    if (day !== value) onValueChange(day);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      // Yalnızca takvimi kapatır; içinde bulunduğu pencere açık kalır
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    const isDay = (event.target as HTMLElement).dataset.day !== undefined;
    const moves: Record<string, DateKey> = {
      ArrowLeft: addDays(cursor, -1),
      ArrowRight: addDays(cursor, 1),
      ArrowUp: addDays(cursor, -7),
      ArrowDown: addDays(cursor, 7),
      Home: addDays(cursor, -weekdayIndex(cursor)),
      End: addDays(cursor, 6 - weekdayIndex(cursor)),
      PageUp: addMonths(cursor, -1),
      PageDown: addMonths(cursor, 1),
    };
    if (isDay && event.key in moves) {
      event.preventDefault();
      moveFocus.current = true;
      setCursor(clamp(moves[event.key]));
    }
  }

  const monthButton = (step: number) => {
    const target = addMonths(cursor, step);
    const Icon = step < 0 ? ChevronLeftIcon : ChevronRightIcon;
    const outside =
      step < 0 ? target.slice(0, 7) < min.slice(0, 7) : target.slice(0, 7) > max.slice(0, 7);
    return (
      <button
        type="button"
        disabled={outside}
        aria-label={step < 0 ? "Önceki ay" : "Sonraki ay"}
        onClick={() => setCursor(clamp(target))}
        className={cn(iconButton, "size-control-sm")}
      >
        <Icon width={16} height={16} />
      </button>
    );
  };

  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      {name && <input type="hidden" name={name} value={value} />}
      <div
        className="contents"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-describedby={describedBy(id, hint, error)}
          onClick={() => (open ? setOpen(false) : show())}
          className={cn(
            controlClass,
            "hover:bg-surface-2 flex items-center justify-between gap-2 text-left",
            open && "border-primary",
            error && "border-error",
          )}
        >
          <span className="truncate">{shortLabel(value)}</span>
          <CalendarIcon width={16} height={16} className="text-muted shrink-0" />
        </button>

        {open && (
          <div
            ref={popoverRef}
            popover="manual"
            role="dialog"
            aria-label="Tarih seç"
            onKeyDown={handleKeyDown}
            // Boş yere tıklanınca odak kaybolup takvim kapanmasın
            onMouseDown={(e) => e.preventDefault()}
            className="border-line bg-surface text-text fixed inset-auto m-0 overflow-y-auto rounded-md border p-2 shadow-lg"
          >
            <div className="mb-1 flex items-center justify-between">
              {monthButton(-1)}
              <span id={monthId} aria-live="polite" className="text-sm font-semibold">
                {formatMonth(`${month}-01`)}
              </span>
              {monthButton(1)}
            </div>
            <table role="grid" aria-labelledby={monthId} className="border-collapse">
              <thead>
                <tr>
                  {weekdays.map((day) => (
                    <th key={day} scope="col" className="text-muted pb-1 text-[11px] font-medium">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthGrid(cursor).map((week) => (
                  <tr key={week[0]}>
                    {week.map((day) => (
                      <td key={day} role="gridcell" aria-selected={day === value} className="p-0">
                        <button
                          type="button"
                          data-day={day}
                          tabIndex={day === cursor ? 0 : -1}
                          disabled={day < min || day > max}
                          aria-label={formatDate(day, "full")}
                          aria-current={day === today ? "date" : undefined}
                          onClick={() => choose(day)}
                          className={cn(
                            "h-control-sm w-control flex items-center justify-center rounded-sm text-sm tabular-nums transition",
                            "focus-visible:outline-primary focus-visible:outline-2",
                            "disabled:cursor-not-allowed disabled:opacity-30",
                            day === value
                              ? "bg-primary text-primary-fg font-semibold"
                              : "enabled:hover:bg-surface-2",
                            day !== value && !day.startsWith(month) && "text-muted/60",
                            day !== value && day === today && "text-primary font-semibold",
                          )}
                        >
                          {Number(day.slice(8))}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-line mt-1.5 flex gap-1 border-t pt-1.5">
              {[today, addDays(today, -1)].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => choose(day)}
                  className={cn(iconButton, "h-control-sm flex-1 text-xs font-semibold")}
                >
                  {shortLabel(day)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Field>
  );
}

const iconButton = cn(
  "text-muted hover:bg-surface-2 hover:text-text flex items-center justify-center rounded-sm transition",
  "focus-visible:outline-primary focus-visible:outline-2",
  "disabled:cursor-not-allowed disabled:opacity-30",
);
