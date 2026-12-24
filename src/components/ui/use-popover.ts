import { useLayoutEffect, type RefObject } from "react";

const GAP = 4;
const EDGE = 8;

type PopoverOptions = {
  open: boolean;
  /** Altında (yer yoksa üstünde) açılacağı düğme */
  triggerRef: RefObject<HTMLElement | null>;
  /** popover="manual" verilmiş öğe; yalnızca açıkken çizilir */
  popoverRef: RefObject<HTMLElement | null>;
  maxHeight: number;
  /** En az düğme kadar geniş olsun */
  matchWidth?: boolean;
};

/**
 * Açılır parçayı üst katmanda gösterir ve düğmenin yanında tutar.
 * Üst katmanda olduğu için kart ya da pencere içinde kesilmez.
 */
export function usePopover({
  open,
  triggerRef,
  popoverRef,
  maxHeight,
  matchWidth = false,
}: PopoverOptions) {
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!open || !trigger || !popover) return;

    function place() {
      if (!trigger || !popover) return;
      const rect = trigger.getBoundingClientRect();
      if (matchWidth) popover.style.minWidth = `${rect.width}px`;
      popover.style.maxHeight = `${maxHeight}px`;
      const below = window.innerHeight - rect.bottom - GAP - EDGE;
      const above = rect.top - GAP - EDGE;
      const wanted = Math.min(popover.scrollHeight + 2, maxHeight);
      const up = below < wanted && above > below;
      const height = Math.min(wanted, up ? above : below);
      const left = Math.min(rect.left, window.innerWidth - popover.offsetWidth - EDGE);
      popover.style.maxHeight = `${height}px`;
      popover.style.left = `${Math.max(left, EDGE)}px`;
      popover.style.top = `${up ? rect.top - GAP - height : rect.bottom + GAP}px`;
    }

    popover.showPopover();
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, triggerRef, popoverRef, maxHeight, matchWidth]);
}
