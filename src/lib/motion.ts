/**
 * @file src/lib/motion.ts
 * @description Single source of truth for motion in Zinok.
 *
 * Why this exists: before this module, 90 transition objects hardcoded eight different
 * durations (0.12 … 0.45), the curve [0.16, 1, 0.3, 1] was pasted by hand 20 times, and
 * springs existed only in the mascot. Nothing was reusable, so nothing was consistent.
 *
 * Everything here is plain data — no React, no framer-motion import — so it can be unit
 * tested and consumed from anywhere (framer-motion transitions, CSS custom properties,
 * plain CSS transitions).
 *
 * The easing curves mirror the `--ease-*` tokens declared in src/index.css.
 */

/** Durations in seconds. `fast` is the default for micro-interactions. */
export const DURATION = {
  /** State flips that must feel instant (hover, press). */
  instant: 0.09,
  /** Menus, tooltips, toggles. */
  fast: 0.14,
  /** The default: popovers, dialogs, drawers. */
  base: 0.2,
  /** Larger surfaces entering or leaving. */
  slow: 0.3,
  /** Deliberate, hero-level transitions. */
  slower: 0.45,
} as const;

export type DurationToken = keyof typeof DURATION;

/** Cubic-bezier curves. Tuples so they can be handed straight to framer-motion. */
export const EASE = {
  /** Symmetric in/out — the workhorse. */
  standard: [0.2, 0, 0, 1] as const,
  /** Fast start, long settle — elements arriving. */
  decelerate: [0.16, 1, 0.3, 1] as const,
  /** Slow start, quick exit — elements leaving. */
  accelerate: [0.4, 0, 1, 1] as const,
  /** Slightly stronger version of standard for focus-drawing moments. */
  emphasized: [0.2, 0, 0, 1] as const,
} as const;

export type EaseToken = keyof typeof EASE;

/** Spring presets for anything that should feel physical rather than timed. */
export const SPRING = {
  /** Follows a pointer or a toggle without overshoot. */
  snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.6 },
  /** Calm settle for layout shifts and mascot eye tracking. */
  gentle: { type: 'spring', stiffness: 120, damping: 22, mass: 0.7 },
  /** Small, controlled overshoot for confirmations. */
  bouncy: { type: 'spring', stiffness: 300, damping: 18, mass: 0.7 },
} as const;

/** Ready-made transitions. */
export const TRANSITION = {
  /** Hover/press feedback. */
  instant: { duration: DURATION.instant, ease: EASE.standard },
  /** Menus, tooltips, inline reveals. */
  fast: { duration: DURATION.fast, ease: EASE.standard },
  /** Popovers and dialogs. */
  base: { duration: DURATION.base, ease: EASE.decelerate },
  /** Sheets, drawers, large panels. */
  slow: { duration: DURATION.slow, ease: EASE.decelerate },
  /** View-level cross-fades. */
  fade: { duration: DURATION.base, ease: EASE.standard },
  /** Springy settle. */
  settle: SPRING.gentle,
} as const;

/** Shared variants. Each is a plain object so it can be spread or referenced. */
export const VARIANTS = {
  /** Standard "arrives from below" for cards and rows. */
  fadeUp: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 6 },
  },
  /** Menus and popovers: scale from 0.98, never from 0. */
  popover: {
    initial: { opacity: 0, y: -4, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -4, scale: 0.98 },
  },
  /** Dialogs: rise slightly further than a popover. */
  dialog: {
    initial: { opacity: 0, scale: 0.97, y: 8 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97, y: 8 },
  },
  /** Backdrop wash behind dialogs and sheets. */
  backdrop: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
} as const;

/**
 * Maps the legacy literal durations found across the codebase onto the scale.
 * Exported so the mapping is reviewable and testable rather than buried in a codemod.
 */
export const LEGACY_DURATION_MAP: Readonly<Record<string, DurationToken>> = {
  '0.09': 'instant',
  '0.12': 'fast',
  '0.13': 'fast',
  '0.14': 'fast',
  '0.15': 'base',
  '0.16': 'base',
  '0.18': 'base',
  '0.2': 'base',
  '0.22': 'slow',
  '0.28': 'slow',
  '0.3': 'slow',
  '0.35': 'slower',
  '0.4': 'slower',
  '0.45': 'slower',
};
