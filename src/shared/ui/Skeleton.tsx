/**
 * @file src/shared/ui/Skeleton.tsx
 * @description Loading placeholder.
 *
 * `aria-hidden` is deliberate: a skeleton is a visual stand-in, and the region that owns it
 * is responsible for announcing the busy state (see `ThinkingIndicator` for the pattern).
 */

import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SkeletonProps {
  /** Size and radius, e.g. `h-3 w-24 rounded-full`. */
  className?: string;
  children?: ReactNode;
}

export function Skeleton({ className, children }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-[var(--surface-subtle)]', className)}
    >
      {children}
    </div>
  );
}

/** A short stack of skeleton lines. `lines` excludes the last (shorter) line. */
export function SkeletonLines({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          className={cn('h-3', index === lines - 1 ? 'w-2/5' : index % 2 === 0 ? 'w-full' : 'w-4/5')}
        />
      ))}
    </div>
  );
}
