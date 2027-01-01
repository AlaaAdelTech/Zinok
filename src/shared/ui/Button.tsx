/**
 * @file src/shared/ui/Button.tsx
 * @description The button. One place decides height, radius, focus ring and disabled state.
 *
 * Before this file the same primary button was pasted 154 times across `src/`, in six
 * different heights (h-7 … h-10) and three different disabled opacities (40/45/50). The
 * variants below are the ones that actually exist in the product — nothing aspirational.
 *
 * Every variant carries the same focus treatment so keyboard users get one consistent ring,
 * and `disabled:` uses `pointer-events-none` as well as the opacity so a disabled button
 * cannot be clicked through a wrapper's onClick.
 */

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ButtonVariant =
  /** The one accent-filled action in a view. */
  | 'primary'
  /** Outlined on the card surface — the default secondary action. */
  | 'secondary'
  /** No chrome until hover; for toolbars and inline actions. */
  | 'ghost'
  /** Low-emphasis accent tint. */
  | 'soft'
  /** Destructive. */
  | 'danger';

export type ButtonSize =
  /** h-7 — dense toolbars, chips. */
  | 'sm'
  /** h-8 — the workhorse inside panels. */
  | 'md'
  /** h-9 — dialog footers. */
  | 'lg';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--theme-accent)] text-white shadow-sm hover:bg-[var(--theme-accent-hover)]',
  secondary:
    'border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]',
  ghost:
    'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
  soft: 'bg-[var(--theme-accent)]/10 text-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/15',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-xs',
  md: 'h-8 px-3 text-sm',
  lg: 'h-9 px-4 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the container width. */
  block?: boolean;
  /** Renders a spinner before the label and blocks clicks. */
  loading?: boolean;
  /** Leading icon. */
  icon?: ReactNode;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'lg',
    block = false,
    loading = false,
    icon,
    className,
    disabled,
    type = 'button',
    children,
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]/40',
        'disabled:pointer-events-none disabled:opacity-45',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        block && 'w-full',
        className
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
});
