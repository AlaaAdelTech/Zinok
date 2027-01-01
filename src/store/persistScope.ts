/**
 * @file src/store/persistScope.ts
 * @description Per-user namespacing for persisted browser state.
 *
 * Why this exists: zustand's `persist` middleware writes one global key, so on a shared
 * browser the next signed-in user inherited the previous user's conversations, agents and
 * memories. Every persisted key is now suffixed with the active scope
 * (`::guest` or `::user:<id>`), and device-level records (the local credential registry and
 * the active session) are split out into a separate `::device` blob so they survive a scope
 * switch while workspace data does not.
 *
 * The scope pointer itself is a bare pointer with no user data in it; see the limitation
 * documented in docs/ARCHITECTURE.md §4.
 */

import type { StateStorage } from 'zustand/middleware';

/** Scope used whenever nobody is signed in. */
export const GUEST_SCOPE = 'guest';

/** Pointer key holding the scope the next page load should hydrate. */
export const SCOPE_POINTER_KEY = 'zinok:active-scope';

/** Base names of every persisted store in the app. */
export const PERSIST_BASE_NAMES = ['zinok-workspace-v1', 'zinok-inbox-v1'] as const;

/** Pre-v3 keys that held unscoped state for the single local user. */
const LEGACY_KEY_MIGRATIONS: ReadonlyArray<{ legacy: string; baseName: string }> = [
  { legacy: 'axoz-workspace-v1', baseName: 'zinok-workspace-v1' },
  { legacy: 'axoz-inbox-v1', baseName: 'zinok-inbox-v1' },
];

const MAX_SCOPE_LENGTH = 200;

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeGet(key: string): string | null {
  if (!hasLocalStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Notified when a persisted write could not be stored (quota or privacy mode). */
type PersistWriteFailureListener = (detail: { key: string; bytes: number }) => void;

let persistWriteFailureListener: PersistWriteFailureListener | null = null;

/**
 * Registers the single UI listener that turns a silent storage failure into a visible warning.
 * Without it a full `localStorage` dropped every write with no feedback at all.
 */
export function setPersistWriteFailureListener(
  listener: PersistWriteFailureListener | null
): void {
  persistWriteFailureListener = listener;
}

function isQuotaError(error: unknown): boolean {
  if (!(error instanceof DOMException)) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function safeSet(key: string, value: string): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    // Quota or privacy mode: persistence degrades to in-memory, never throws.
    if (isQuotaError(error)) {
      persistWriteFailureListener?.({ key, bytes: value.length });
    }
  }
}

function safeRemove(key: string): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}

/** Builds the scope identifier for a signed-in user. */
export function userScope(userId: string): string {
  return `user:${userId}`;
}

/** Builds the storage key for a base name inside a scope. */
export function scopedStorageKey(baseName: string, scope: string): string {
  return `${baseName}::${scope}`;
}

let cachedScope: string | null = null;

/** Returns the scope currently backing every persisted store. */
export function getActivePersistScope(): string {
  if (cachedScope) return cachedScope;
  const stored = safeGet(SCOPE_POINTER_KEY);
  cachedScope =
    stored && stored.length > 0 && stored.length <= MAX_SCOPE_LENGTH ? stored : GUEST_SCOPE;
  return cachedScope;
}

/**
 * Switches the active scope.
 * @returns `true` when the scope actually changed, so callers know a rehydrate is required.
 */
export function ensurePersistScope(scope: string | null): boolean {
  const next = scope && scope.length > 0 ? scope.slice(0, MAX_SCOPE_LENGTH) : GUEST_SCOPE;
  const changed = getActivePersistScope() !== next;
  cachedScope = next;
  safeSet(SCOPE_POINTER_KEY, next);
  return changed;
}

/** True when a scope already has persisted data for the given base name. */
export function hasPersistedScope(baseName: string, scope: string): boolean {
  return Boolean(safeGet(scopedStorageKey(baseName, scope)));
}

/**
 * Moves the guest workspace into the signing-in user's scope, once.
 *
 * It is a move rather than a copy on purpose: the guest scope must be left empty so that
 * nothing of the signed-in user is visible again after they sign out.
 */
export function adoptGuestScopeForUser(userId: string): void {
  const target = userScope(userId);
  for (const baseName of PERSIST_BASE_NAMES) {
    const guestKey = scopedStorageKey(baseName, GUEST_SCOPE);
    const targetKey = scopedStorageKey(baseName, target);
    const guestRaw = safeGet(guestKey);
    if (!guestRaw) continue;
    if (safeGet(targetKey)) continue; // The user already has their own data — never overwrite.
    safeSet(targetKey, guestRaw);
    safeRemove(guestKey);
  }
}

/**
 * One-time migration of the pre-v3 unscoped keys into the active scope.
 * Runs at module evaluation, before any store is created, so the first hydration sees it.
 */
function migrateLegacyPersistKeys(): void {
  if (!hasLocalStorage()) return;
  const scope = getActivePersistScope();
  for (const { legacy, baseName } of LEGACY_KEY_MIGRATIONS) {
    const legacyRaw = safeGet(legacy);
    if (!legacyRaw) continue;
    const targetKey = scopedStorageKey(baseName, scope);
    if (!safeGet(targetKey)) safeSet(targetKey, legacyRaw);
    safeRemove(legacy);
  }
}

interface PersistedEnvelope {
  state?: Record<string, unknown>;
  version?: number;
}

function parseEnvelope(raw: string | null): PersistedEnvelope {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as PersistedEnvelope;
  } catch {
    // Corrupt payload: treat as absent rather than crashing the boot.
  }
  return {};
}

export interface ScopedStorageOptions {
  /** Store key base name, e.g. `zinok-workspace-v1`. */
  baseName: string;
  /**
   * State keys that belong to the device rather than to the user
   * (credential registry, active session). They live in a separate blob that is shared
   * across scopes and is never wiped by a scope switch.
   */
  deviceFields?: readonly string[];
}

/**
 * `persist` storage adapter that resolves the effective key on every read/write from the
 * active scope, so a single store instance can serve every user without being recreated.
 */
export function createScopedStorage({
  baseName,
  deviceFields = [],
}: ScopedStorageOptions): StateStorage {
  const deviceKey = `${baseName}::device`;

  return {
    getItem: () => {
      const scopedRaw = safeGet(scopedStorageKey(baseName, getActivePersistScope()));
      const deviceRaw = safeGet(deviceKey);
      if (!scopedRaw && !deviceRaw) return null;

      const scoped = parseEnvelope(scopedRaw);
      const device = parseEnvelope(deviceRaw);
      return JSON.stringify({
        state: { ...(scoped.state ?? {}), ...(device.state ?? {}) },
        version: scoped.version ?? device.version,
      });
    },

    setItem: (_name, value) => {
      const envelope = parseEnvelope(value);
      const state: Record<string, unknown> = { ...(envelope.state ?? {}) };
      const deviceState: Record<string, unknown> = {};

      for (const field of deviceFields) {
        if (field in state) {
          deviceState[field] = state[field];
          delete state[field];
        }
      }

      safeSet(
        scopedStorageKey(baseName, getActivePersistScope()),
        JSON.stringify({ state, version: envelope.version })
      );

      if (deviceFields.length > 0) {
        // Merge with the existing device blob so a partialize change can never drop
        // credentials that simply were not part of this write.
        const existingDevice = parseEnvelope(safeGet(deviceKey));
        safeSet(
          deviceKey,
          JSON.stringify({
            state: { ...(existingDevice.state ?? {}), ...deviceState },
            version: envelope.version,
          })
        );
      }
    },

    removeItem: () => {
      safeRemove(scopedStorageKey(baseName, getActivePersistScope()));
    },
  };
}

// Boot-time side effect: must run before the first store hydrates, therefore before any
// store module is evaluated. `src/main.tsx` imports this module first for that reason.
migrateLegacyPersistKeys();

