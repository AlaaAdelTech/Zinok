/**
 * @file src/shared/ui/Field.tsx
 * @description Label + control + hint/error. The form-row shape used by every dialog.
 *
 * The label style here (`mb-1 block text-sm font-medium text-[var(--ink-secondary)]`) is the
 * one that was copied into a hundred dialogs; it is now defined once so a change to the form
 * rhythm is a one-file change.
 */

import { useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface FieldProps {
  /** Visible label. */
  label: string;
  /**
   * Explicit `id` for the control. When omitted, `Field` generates one and passes it to
   * `children` only if you render the control yourself — so prefer passing `id` when the
   * control is an `<input>`/`<select>`/`<textarea>`.
   */
  htmlFor?: string;
  /** Marks the label with an asterisk. Does not add `required` to the control. */
  required?: boolean;
  /** Supporting line under the control. Replaced by `error` when both are set. */
  hint?: string;
  /** Validation message. Rendered in the destructive colour. */
  error?: string;
  className?: string;
  children: ReactNode;
}

export function Field({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = htmlFor ?? generatedId;
  const describedBy = hint || error ? `${controlId}-desc` : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={controlId}
        className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]"
      >
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={describedBy}
          className={cn('mt-1 text-xs', error ? 'text-rose-600' : 'text-[var(--ink-muted)]')}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
