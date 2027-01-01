/**
 * @file src/shared/ui/IconButton.tsx
 * @description An icon-only button. `label` is required, because an icon-only control with
 * no accessible name is invisible to screen readers and was the single most common
 * accessibility bug in this codebase (85 near-identical hand-rolled variants).
 *
 * The class strings below were lifted verbatim from the dominant patterns found in `src/`,
 * so migrating a call site is a no-op visually.
 */

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type IconButtonSize =
  /** h-6 w-6 rounded-md — inside dense rows. */
  | 'xs'
  /** h-7 w-7 rounded-lg — toolbar default. */
  | 'sm'
  /** h-8 w-8 rounded-lg — panel headers. */
  | 'md';

export type IconButtonTone =
  /** Resting ink-muted, accent ink on hover. The default. */
  | 'muted'
  /** Slightly stronger resting ink for headers. */
  | 'secondary'
  /** Destructive hover wash. */
  | 'danger';

const SIZE_CLASS: Record<IconButtonSize, string> = {
  xs: 'h-6 w-6 rounded-md',
  sm: 'h-7 w-7 rounded-lg',
  md: 'h-8 w-8 rounded-lg',
};

const TONE_CLASS: Record<IconButtonTone, string> = {
  muted:
    'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
  secondary:
    'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
  danger: 'text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600',
};

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  /** Accessible name. Required — the icon alone is not a label. */
  label: string;
  size?: IconButtonSize;
  tone?: IconButtonTone;
  /** The icon element. */
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'sm', tone = 'muted', className, type = 'button', children, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]/40',
        'disabled:pointer-events-none disabled:opacity-45',
        SIZE_CLASS[size],
        TONE_CLASS[tone],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
