import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MIN_PASSWORD_LENGTH, validatePassword } from '../lib/password.ts';

test('new passwords must meet the longer minimum; no network or breached-password claim', () => {
  assert.equal(MIN_PASSWORD_LENGTH, 15);
  const fixture = n => 'A!' + 'a'.repeat(n-2);
  assert.notEqual(validatePassword(fixture(MIN_PASSWORD_LENGTH - 1)), null);
  assert.equal(validatePassword(fixture(MIN_PASSWORD_LENGTH)), null);
  assert.notEqual(validatePassword('a!'.repeat(10)), null);
  assert.notEqual(validatePassword('Aa'.repeat(10)), null);
});

test('registration, recovery and account changes use the same minimum and translations', () => {
  for (const path of ['app/(auth)/register/page.tsx','app/(auth)/reset-password/page.tsx','app/(private)/settings/account/page.tsx']) {
    const source = readFileSync(new URL('../'+path,import.meta.url),'utf8');
    assert.match(source,/MIN_PASSWORD_LENGTH/);
    assert.doesNotMatch(source,/minLength=\{10\}/);
  }
  const translations = readFileSync(new URL('../lib/i18n.ts',import.meta.url),'utf8');
  assert.match(translations,/Mínimo 15 caracteres/);
  assert.match(translations,/At least 15 characters/);
});
