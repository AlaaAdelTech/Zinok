/**
 * @file src/shared/ui/Avatar.tsx
 * @description The single avatar primitive for the app.
 *
 * Replaces four independent implementations that disagreed on size, radius, fallback colour
 * and image handling. This one owns:
 *  - an explicit size scale (xs…xl) instead of per-call `h-9 w-9 text-sm` strings
 *  - `width`/`height` attributes + `loading="lazy"` + `decoding="async"` (no CLS, no eager
 *    fetch of off-screen avatars)
 *  - a fade-in on load and a graceful fall back to initials on error
 *  - a deterministic tone derived from the name (see src/lib/avatarColor.ts)
 *  - an optional presence dot, corner badge and presence ring
 */

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { DURATION, EASE } from '../../lib/motion';
import { deriveAvatarTone, deriveInitials } from '../../lib/avatarColor';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'rounded';
export type AvatarPresence = 'online' | 'busy' | 'offline';

const SIZE_META: Record<AvatarSize, { box: string; text: string; px: number }> = {
  xs: { box: 'h-6 w-6', text: 'text-2xs', px: 24 },
  sm: { box: 'h-8 w-8', text: 'text-xs', px: 32 },
  md: { box: 'h-9 w-9', text: 'text-sm', px: 36 },
  lg: { box: 'h-12 w-12', text: 'text-lg', px: 48 },
  xl: { box: 'h-16 w-16', text: 'text-2xl', px: 64 },
};

const PRESENCE_COLOR: Record<AvatarPresence, string> = {
  online: 'bg-emerald-500',
  busy: 'bg-amber-500',
  offline: 'bg-[var(--ink-muted)]',
};

export interface AvatarProps {
  /** Display name — used for alt text, initials and the derived tone. */
  name: string;
  /** Image URL. Falls back to initials when missing or broken. */
  src?: string | null;
  /** Explicit brand colour (e.g. an agent colour). Overrides the derived tone. */
  color?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  /** Small element pinned to the bottom-end corner (channel glyph, agent mark…). */
  badge?: ReactNode;
  /** Presence dot on the bottom-end corner. */
  presence?: AvatarPresence;
  /** Draws a ring around the avatar — used for "who is speaking" states. */
  ring?: boolean;
  /** Overrides the derived initials. */
  initials?: string;
  className?: string;
  /** Tooltip / accessible description. */
  title?: string;
}


export function Avatar({
  name,
  src,
  color,
  size = 'md',
  shape = 'circle',
  badge,
  presence,
  ring = false,
  initials,
  className,
  title,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // A new src must get a fresh chance to load.
  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const meta = SIZE_META[size];
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';
  const showImage = Boolean(src && !failed);
  const tone = deriveAvatarTone(name);
  const label = initials ?? deriveInitials(name);

  return (
    <span
      className={cn('relative inline-flex shrink-0 align-middle', meta.box, className)}
      title={title ?? name}
    >
      <span
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden',
          shapeClass,
          ring &&
            'ring-2 ring-[var(--theme-accent)] ring-offset-2 ring-offset-[var(--surface-canvas)]',
          'shadow-elevation-1'
        )}
        style={showImage ? undefined : { backgroundColor: color ?? tone.background }}
      >
        {showImage ? (
          <motion.img
            src={src!}
            alt={name}
            width={meta.px}
            height={meta.px}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={loaded ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: DURATION.fast, ease: EASE.standard }}
            className={cn('h-full w-full object-cover', shapeClass)}
          />
        ) : (
          <span
            aria-hidden="true"
            className={cn('font-semibold leading-none', meta.text)}
            style={{ color: tone.foreground }}
          >
            {label}
          </span>
        )}
      </span>

      {badge && (
        <span className="absolute -bottom-0.5 -end-0.5 inline-flex items-center justify-center rounded-full bg-[var(--surface-card)] shadow-elevation-1 ring-1 ring-[var(--border-hairline)]">
          {badge}
        </span>
      )}

      {presence && (
        <span
          className={cn(
            'absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--surface-canvas)]',
            PRESENCE_COLOR[presence]
          )}
          aria-hidden="true"
        />
      )}
    </span>
  );
}

export interface AvatarGroupItem {
  id: string;
  name: string;
  src?: string | null;
  color?: string;
}

/**
 * Overlapping avatar stack with a `+N` overflow chip.
 * Uses logical margins (`-ms-*`) so it stacks correctly in RTL.
 */
export function AvatarGroup({
  items,
  max = 4,
  size = 'sm',
  className,
}: {
  items: readonly AvatarGroupItem[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}) {
  const visible = items.slice(0, max);
  const overflow = items.length - visible.length;
  const meta = SIZE_META[size];

  return (
    <span className={cn('inline-flex items-center', className)}>
      {visible.map((item, index) => (
        <Avatar
          key={item.id}
          name={item.name}
          src={item.src}
          color={item.color}
          size={size}
          className={index === 0 ? undefined : '-ms-2'}
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            '-ms-2 inline-flex items-center justify-center rounded-full bg-[var(--surface-active)] font-semibold text-[var(--ink-secondary)] ring-1 ring-[var(--surface-canvas)]',
            meta.box,
            meta.text
          )}
        >
          +{overflow}
        </span>
      )}
    </span>
  );
}
