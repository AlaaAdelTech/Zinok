/**
 * @file src/components/ThinkingIndicator.tsx
 * @description Three-dot "thinking" indicator shown while a reply is being produced.
 *
 * Replaces the static "Preparing response…" text. The dots are transform/opacity only, so
 * they stay on the compositor, and `MotionConfig reducedMotion="user"` (set in App.tsx)
 * neutralises them for users who ask for reduced motion — the label stays readable either way.
 */

import { motion } from 'framer-motion';
import { DURATION, EASE } from '../lib/motion';
import { cn } from '../utils/cn';

export function ThinkingDots({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      aria-hidden="true"
    >
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="block h-1.5 w-1.5 rounded-full bg-current"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -2.5, 0] }}
          transition={{
            duration: 1.05,
            ease: EASE.standard,
            repeat: Infinity,
            repeatType: 'loop',
            delay: index * 0.14,
          }}
        />
      ))}
    </span>
  );
}

export function ThinkingIndicator({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.fast, ease: EASE.standard }}
      role="status"
      aria-live="polite"
      className={cn('flex items-center gap-2 text-md text-[var(--ink-muted)]', className)}
    >
      <ThinkingDots />
      <span>{label}</span>
    </motion.div>
  );
}
