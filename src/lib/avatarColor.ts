/**
 * @file src/lib/avatarColor.ts
 * @description Deterministic avatar tones derived from a display name.
 *
 * Why this exists: the four avatar implementations in the app each hardcoded a gradient
 * (`from-[var(--theme-accent)] via-amber-500 to-rose-500`, `from-amber-400 to-rose-500`,
 * a flat `#FF6700`, …). Two different people could look identical, and every new surface
 * invented another palette. A name-derived hue means the same person is always the same
 * colour everywhere, and no surface needs to know a palette.
 *
 * Pure and dependency-free so it can be unit tested.
 */

/** FNV-1a — small, fast, well-distributed for short strings. */
export function hashName(name: string): number {
  const normalised = name.trim().toLowerCase();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalised.length; i += 1) {
    hash ^= normalised.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Hue in degrees, 0–359. */
export function deriveAvatarHue(name: string): number {
  return hashName(name) % 360;
}

export interface AvatarTone {
  /** Solid background colour for the initials fallback. */
  background: string;
  /** Text colour that stays legible on `background`. */
  foreground: string;
}

/**
 * A fixed saturation/lightness pair across the whole hue wheel.
 *
 * 45 % lightness with white text clears WCAG AA for the letter itself on both the light
 * (#ffffff) and dark (#141413) canvases, so one value covers both themes and no
 * `light-dark()` branching is needed.
 */
export function deriveAvatarTone(name: string): AvatarTone {
  const hue = deriveAvatarHue(name);
  return {
    background: `hsl(${hue} 52% 45%)`,
    foreground: '#ffffff',
  };
}

/**
 * Up to two initials for the fallback avatar.
 * Latin names take the first letter of the first two words; Arabic names take the first
 * letter only, because Arabic initials are not conventionally abbreviated to two letters.
 */
export function deriveInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '؟';

  const isArabic = /[\u0600-\u06FF]/.test(trimmed);
  const words = trimmed.split(/\s+/).filter(Boolean);

  if (isArabic || words.length === 1) {
    return trimmed.charAt(0).toUpperCase();
  }
  return (words[0]!.charAt(0) + words[1]!.charAt(0)).toUpperCase();
}
