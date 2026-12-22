
import test from 'node:test';
import assert from 'node:assert/strict';
import { administrators } from '../js/data/administrators.js';
import { getCurrentAdmin, loginAdmin, logoutAdmin, requireAdmin } from '../js/services/admin-auth.js';

function resetSession() {
  const values = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  return values;
}

test('Utan administratörssession nekas administratörsåtgärder', () => {
  resetSession();
  assert.equal(getCurrentAdmin(), null);
  assert.throws(() => requireAdmin(), /administratör/);
});

test('Rätt administratörsuppgifter skapar session utan att spara lösenordet', () => {
  const values = resetSession();
  const account = administrators[0];
  loginAdmin(` ${account.email.toUpperCase()} `, account.password);
  assert.equal(getCurrentAdmin().id, account.id);
  assert.equal(requireAdmin().email, account.email);
  assert.equal(Object.hasOwn(getCurrentAdmin(), 'password'), false);
  assert.ok([...values.values()].every((value) => !value.includes(account.password)));
});

test('Fel e-post eller lösenord ger inte en administratörssession', () => {
  resetSession();
  const account = administrators[0];
  for (const [email, password] of [
    [account.email, 'fel'],
    ['kund@example.test', account.password],
    [account.email, `${account.password} `],
    [account.email, undefined],
  ]) {
    assert.throws(() => loginAdmin(email, password), /Fel e-postadress eller lösenord/);
    assert.equal(getCurrentAdmin(), null);
  }
});

test('Ogiltig sessionsdata ger inte administratörstillgång', () => {
  resetSession();
  for (const value of ['ogiltig json', 'true', JSON.stringify({ id: 'kund-1', role: 'admin' })]) {
    sessionStorage.setItem('westcoast-admin-session', value);
    assert.equal(getCurrentAdmin(), null);
  }
});

test('Utloggning avslutar administratörssessionen', () => {
  resetSession();
  loginAdmin(administrators[0].email, administrators[0].password);
  logoutAdmin();
  assert.equal(getCurrentAdmin(), null);
  assert.throws(() => requireAdmin(), /administratör/);
});

test('Blockerad sessionslagring ger begripligt fel utan lyckad inloggning', () => {
  globalThis.sessionStorage = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('Blocked');
    },
  };
  assert.equal(getCurrentAdmin(), null);
  assert.throws(
    () => loginAdmin(administrators[0].email, administrators[0].password),
    /sessionslagring/,
  );
});
