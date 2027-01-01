/**
 * @file src/shared/ui/Collapse.tsx
 * @description Animated height collapse without `height: 'auto'`.
 *
 * Why this exists: seven surfaces used to animate `height: 0 → 'auto'`. That forces
 * framer-motion to measure the target height with a synchronous layout read, pin the
 * element to a pixel height for the duration of the tween, and re-measure whenever the
 * content changes mid-flight (a list growing while it is open simply clips). Animating
 * `grid-template-rows: 0fr → 1fr` lets the browser resolve the target natively, keeps the
 * element on a single `grid` layout path, and stays correct when children mount or unmount
 * during the transition.
 *
 * Structure — three layers, each with one job:
 *   grid element      → owns the animated `grid-template-rows` (and any border/background)
 *   clipping wrapper  → `min-h-0 overflow-hidden`, so `0fr` really hides the content
 *   content wrapper   → padding / gap / flex. Padding must NOT sit on the grid element or
 *                       the clipping wrapper, or it survives the collapse as a visible stub.
 */

import { AnimatePresence, m } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { DURATION, EASE } from '../../lib/motion';

export interface CollapseProps {
  /** Whether the content is expanded. */
  open: boolean;
  /** Classes for the outer grid element — margins, borders, background. No padding. */
  className?: string;
  /** Classes for the content wrapper — padding, gap, flex direction. */
  contentClassName?: string;
  /**
   * Set to `false` when a popover inside the content must be allowed to escape the box
   * (the `TaskComposerCard` toolbar opens a split menu). Clipping is then the caller's
   * problem; the collapse itself still works because the row height is what animates.
   */
  clip?: boolean;
  /** Duration in seconds. Defaults to `DURATION.base`. */
  duration?: number;
  children: ReactNode;
}

export function Collapse({
  open,
  className,
  contentClassName,
  clip = true,
  duration = DURATION.base,
  children,
}: CollapseProps) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <m.div
          initial={{ opacity: 0, gridTemplateRows: '0fr' }}
          animate={{ opacity: 1, gridTemplateRows: '1fr' }}
          exit={{ opacity: 0, gridTemplateRows: '0fr' }}
          transition={{ duration, ease: EASE.standard }}
          className={cn('grid', className)}
        >
          <div className={cn('min-h-0', clip ? 'overflow-hidden' : 'overflow-visible')}>
            <div className={contentClassName}>{children}</div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
