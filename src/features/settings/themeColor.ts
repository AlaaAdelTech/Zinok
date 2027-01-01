import { ACCENT_COLOR_PRESETS } from './catalogData';
import type { AccentColorId } from './types';

const DEFAULT_ACCENT_PRESET = ACCENT_COLOR_PRESETS.find((preset) => preset.id === 'orange') ?? ACCENT_COLOR_PRESETS[0];

function parseHex(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  const value = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized.padEnd(6, '0').slice(0, 6);
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function toRgbString(hex: string): string {
  const [r, g, b] = parseHex(hex);
  return `${r} ${g} ${b}`;
}

function mixHex(hex: string, target: number, amount: number): string {
  const [r, g, b] = parseHex(hex);
  const mix = (channel: number) => Math.round(channel + (target - channel) * amount);
  return `#${[mix(r), mix(g), mix(b)].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Resolves the persisted accent preset into the CSS variables that drive the
 * entire workspace accent palette (solid, hover, soft, and RGB channels).
 * Selecting "default" restores the standard Zinok orange brand accent.
 */
export function resolveThemeAccentVars(accentColor: AccentColorId): Record<string, string> {
  const preset = ACCENT_COLOR_PRESETS.find((item) => item.id === accentColor);
  const hex = accentColor === 'default' || !preset ? DEFAULT_ACCENT_PRESET.hex : preset.hex;
  const hoverHex = mixHex(hex, 0, 0.12);
  const softHex = mixHex(hex, 255, 0.9);
  return {
    '--theme-accent': hex,
    '--theme-accent-hover': hoverHex,
    '--theme-accent-soft': softHex,
    '--theme-accent-rgb': toRgbString(hex),
  };
}
