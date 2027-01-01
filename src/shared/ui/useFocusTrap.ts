/**
 * @file src/shared/ui/useFocusTrap.ts
 * @description Keyboard focus containment for modal surfaces.
 *
 * Why this exists: 64 dialogs in this codebase declare `role="dialog" aria-modal="true"`
 * but none of them trapped focus, so Tab walked straight out of the dialog and into the
 * page behind it — the classic modal accessibility failure.
 *
 * The hook keeps focus inside `containerRef` while `active`, and restores focus to whatever
 * was focused before the dialog opened.
 */

import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function collectFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    // `offsetParent === null` means the element (or an ancestor) is display:none.
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

export function useFocusTrap(active: boolean, containerRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const initial = collectFocusable(container)[0] ?? container;
    initial.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Tab') return;

      const focusable = collectFocusable(container!);
      if (focusable.length === 0) {
        event.preventDefault();
        container!.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const current = document.activeElement;

      if (event.shiftKey) {
        if (current === first || !container!.contains(current)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (current === last || !container!.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    }

    // Capture phase: the trap must see Tab before any dialog-level handler can stop it.
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [active, containerRef]);
}
