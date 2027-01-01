/**
 * @file src/shared/ui/EmptyState.tsx
 * @description The "nothing here yet" block: icon, title, optional line, optional action.
 *
 * There were 98 `text-center` blocks in `src/`, a dozen of which were the same
 * dashed-border card with an icon on top. This is that card.
 *
 * `variant="bare"` drops the dashed border for use inside a table cell or an already
 * framed panel.
 */

import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface EmptyStateProps {
  /** Icon element, rendered above the title. */
  icon?: ReactNode;
  title: string;
  description?: string;
  /** Primary call to action — usually a `Button`. */
  action?: ReactNode;
  /** `card` draws the dashed frame; `bare` is just the centred stack. */
  variant?: 'card' | 'bare';
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = 'card',
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-10 text-center',
        variant === 'card' && 'rounded-2xl border border-dashed border-[var(--border-hairline)]',
        className
      )}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
        >
          {icon}
        </div>
      )}
      <p className="text-md font-semibold text-[var(--ink-primary)]">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
