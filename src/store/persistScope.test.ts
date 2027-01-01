/**
 * @file src/store/persistScope.test.ts
 * @description Guards the per-user persistence contract: legacy keys are migrated once, device
 * records never enter a user scope, and a user's workspace is moved — never copied — out of the
 * guest scope so nothing is left behind for the next person on the browser.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

const backing = new Map<string, string>();

(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (key: string) => (backing.has(key) ? backing.get(key) : null),
    setItem: (key: string, value: string) => {
      backing.set(key, String(value));
    },
    removeItem: (key: string) => {
      backing.delete(key);
    },
  },
};

// Seeded before the import on purpose: the module migrates legacy keys at evaluation time.
backing.set(
  'axoz-workspace-v1',
  JSON.stringify({ state: { conversations: [{ id: 'legacy-conv' }] }, version: 0 })
);

const persistScope = await import('./persistScope');

test('legacy unscoped keys are migrated into the active scope on boot', () => {
  assert.equal(backing.has('axoz-workspace-v1'), false, 'the legacy key must be consumed');
  const migrated = backing.get('zinok-workspace-v1::guest');
  assert.ok(migrated, 'the legacy blob must land in the guest scope');
  const state = JSON.parse(String(migrated)).state as { conversations: Array<{ id: string }> };
  assert.deepEqual(state.conversations, [{ id: 'legacy-conv' }]);
});

test('ensurePersistScope reports whether the scope actually changed', () => {
  persistScope.ensurePersistScope(persistScope.GUEST_SCOPE);
  assert.equal(persistScope.ensurePersistScope(persistScope.GUEST_SCOPE), false);
  assert.equal(persistScope.ensurePersistScope(persistScope.userScope('u-1')), true);
  assert.equal(persistScope.ensurePersistScope(persistScope.userScope('u-1')), false);
  assert.equal(persistScope.ensurePersistScope(null), true);
  assert.equal(persistScope.getActivePersistScope(), persistScope.GUEST_SCOPE);
});

test('createScopedStorage splits device fields out of the user scope', () => {
  const storage = persistScope.createScopedStorage({
    baseName: 'zinok-workspace-v1',
    deviceFields: ['authAccounts', 'authUser'],
  });
  persistScope.ensurePersistScope(persistScope.userScope('u-2'));

  storage.setItem(
    'zinok-workspace-v1',
    JSON.stringify({
      state: {
        conversations: [{ id: 'conv-a' }],
        authAccounts: [{ id: 'acct-2' }],
        authUser: { id: 'u-2' },
      },
      version: 0,
    })
  );

  const scopedRaw = backing.get('zinok-workspace-v1::user:u-2');
  const deviceRaw = backing.get('zinok-workspace-v1::device');
  assert.ok(scopedRaw, 'the user scope blob must exist');
  assert.ok(deviceRaw, 'the device blob must exist');

  const scopedState = JSON.parse(String(scopedRaw)).state as Record<string, unknown>;
  const deviceState = JSON.parse(String(deviceRaw)).state as Record<string, unknown>;

  assert.deepEqual(scopedState.conversations, [{ id: 'conv-a' }]);
  assert.equal('authAccounts' in scopedState, false, 'credentials must not live in a user scope');
  assert.equal('authUser' in scopedState, false, 'the session must not live in a user scope');
  assert.deepEqual(deviceState.authAccounts, [{ id: 'acct-2' }]);
  assert.deepEqual(deviceState.authUser, { id: 'u-2' });

  // Reads merge both blobs back together.
  const merged = JSON.parse(String(storage.getItem('zinok-workspace-v1'))) as {
    state: Record<string, unknown>;
  };
  assert.deepEqual(merged.state.authAccounts, [{ id: 'acct-2' }]);
  assert.deepEqual(merged.state.conversations, [{ id: 'conv-a' }]);
});

test('a different user never sees the previous user scope', () => {
  const storage = persistScope.createScopedStorage({ baseName: 'zinok-workspace-v1' });
  persistScope.ensurePersistScope(persistScope.userScope('u-3'));
  // Only the device blob (credentials + session) is shared; no workspace data may come across.
  const raw = storage.getItem('zinok-workspace-v1');
  const state = (raw ? JSON.parse(String(raw)) : { state: {} }).state as Record<string, unknown>;
  assert.equal('conversations' in state, false, 'workspace data must not cross user scopes');
});

test('adoptGuestScopeForUser moves the guest workspace and empties the guest scope', () => {
  backing.clear();
  persistScope.ensurePersistScope(persistScope.GUEST_SCOPE);
  backing.set(
    persistScope.scopedStorageKey('zinok-workspace-v1', persistScope.GUEST_SCOPE),
    JSON.stringify({ state: { conversations: [{ id: 'guest-conv' }] }, version: 0 })
  );

  persistScope.adoptGuestScopeForUser('u-4');

  const movedKey = persistScope.scopedStorageKey(
    'zinok-workspace-v1',
    persistScope.userScope('u-4')
  );
  assert.ok(backing.has(movedKey), 'guest data must land in the user scope');
  assert.equal(
    backing.has(persistScope.scopedStorageKey('zinok-workspace-v1', persistScope.GUEST_SCOPE)),
    false,
    'the guest scope must be emptied so nothing leaks back on sign-out'
  );
});

test('adoptGuestScopeForUser never overwrites a user who already has data', () => {
  backing.clear();
  const userKey = persistScope.scopedStorageKey('zinok-workspace-v1', persistScope.userScope('u-5'));
  backing.set(userKey, JSON.stringify({ state: { conversations: [{ id: 'mine' }] }, version: 0 }));
  backing.set(
    persistScope.scopedStorageKey('zinok-workspace-v1', persistScope.GUEST_SCOPE),
    JSON.stringify({ state: { conversations: [{ id: 'guest' }] }, version: 0 })
  );

  persistScope.adoptGuestScopeForUser('u-5');

  const state = JSON.parse(String(backing.get(userKey))).state as {
    conversations: Array<{ id: string }>;
  };
  assert.deepEqual(state.conversations, [{ id: 'mine' }]);
});

test('hasPersistedScope distinguishes a present scope from an absent one', () => {
  backing.clear();
  const key = persistScope.scopedStorageKey('zinok-inbox-v1', persistScope.userScope('u-6'));
  assert.equal(persistScope.hasPersistedScope('zinok-inbox-v1', persistScope.userScope('u-6')), false);
  backing.set(key, JSON.stringify({ state: {}, version: 3 }));
  assert.equal(persistScope.hasPersistedScope('zinok-inbox-v1', persistScope.userScope('u-6')), true);
});

test('a full localStorage does not throw and reports the failure', () => {
  const host = globalThis as unknown as { window: { localStorage: unknown } };
  const original = host.window.localStorage;
  const reported: Array<{ key: string; bytes: number }> = [];

  host.window.localStorage = {
    getItem: () => null,
    setItem: () => {
      throw new DOMException('quota', 'QuotaExceededError');
    },
    removeItem: () => {},
  };
  persistScope.setPersistWriteFailureListener((detail) => reported.push(detail));

  const storage = persistScope.createScopedStorage({
    baseName: 'zinok-quota-probe',
    deviceFields: ['authUser'],
  });
  assert.doesNotThrow(() =>
    storage.setItem('zinok-quota-probe', JSON.stringify({ state: { authUser: null }, version: 0 }))
  );
  assert.ok(reported.length > 0, 'the failure must be reported to the UI listener');
  assert.ok(reported[0]?.key.startsWith('zinok-quota-probe::'), 'the failing key must be reported');

  host.window.localStorage = original;
  persistScope.setPersistWriteFailureListener(null);
});

