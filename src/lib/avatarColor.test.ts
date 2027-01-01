/**
 * @file src/lib/avatarColor.test.ts
 * @description Guards the avatar tone contract: the same person must always get the same
 * colour, the hue must stay inside the wheel, and initials must not produce empty or
 * over-long labels in either script.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveAvatarHue,
  deriveAvatarTone,
  deriveInitials,
  hashName,
} from './avatarColor';

test('hashName is stable and case/whitespace insensitive', () => {
  assert.equal(hashName('Mariam'), hashName('Mariam'));
  assert.equal(hashName('  Mariam  '), hashName('mariam'));
  assert.notEqual(hashName('Mariam'), hashName('Khalid'));
});

test('deriveAvatarHue always lands inside the hue wheel', () => {
  for (const name of ['مريم', 'Khalid', 'نور', 'a', '', '   ', 'Zinok Customer']) {
    const hue = deriveAvatarHue(name);
    assert.ok(hue >= 0 && hue < 360, `hue out of range for "${name}": ${hue}`);
    assert.equal(Number.isInteger(hue), true);
  }
});

test('deriveAvatarTone returns the same tone for the same name', () => {
  const first = deriveAvatarTone('مريم');
  const second = deriveAvatarTone('مريم');
  assert.deepEqual(first, second);
  assert.match(first.background, /^hsl\(\d+ 52% 45%\)$/);
  assert.equal(first.foreground, '#ffffff');
});

test('different names generally get different hues', () => {
  const hues = new Set(
    ['مريم', 'خالد', 'نور', 'Alaa', 'Sara', 'Omar'].map((name) => deriveAvatarHue(name))
  );
  assert.ok(hues.size >= 4, 'expected the palette to spread across names');
});

test('deriveInitials keeps one letter for Arabic and two for Latin names', () => {
  assert.equal(deriveInitials('مريم'), 'م');
  assert.equal(deriveInitials('مريم أحمد'), 'م');
  assert.equal(deriveInitials('Alaa Adel'), 'AA');
  assert.equal(deriveInitials('khalid'), 'K');
  assert.equal(deriveInitials('  نور  '), 'ن');
});

test('deriveInitials never returns an empty label', () => {
  assert.equal(deriveInitials(''), '؟');
  assert.equal(deriveInitials('   '), '؟');
});
