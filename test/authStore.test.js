import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthStore } from '../src/authStore.js';

test('first registered account becomes admin and later accounts become users', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'games-at-home-auth-'));

  try {
    const store = new AuthStore({ filePath: path.join(dir, 'accounts.local.json') });

    const first = await store.register({
      displayName: 'Table Host',
      username: 'host',
      password: 'correct horse battery staple',
    });

    const second = await store.register({
      displayName: 'Player Two',
      username: 'player-two',
      password: 'another good password',
    });

    assert.equal(first.role, 'admin');
    assert.equal(second.role, 'user');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('registered users can log in with their password', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'games-at-home-auth-'));

  try {
    const store = new AuthStore({ filePath: path.join(dir, 'accounts.local.json') });
    await store.register({
      displayName: 'Casey',
      username: 'Casey',
      password: 'family game night',
    });

    const user = await store.verifyLogin({
      username: 'casey',
      password: 'family game night',
    });

    assert.equal(user.username, 'casey');
    assert.equal(user.role, 'admin');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
