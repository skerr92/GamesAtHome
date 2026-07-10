import { mkdir, readFile, writeFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';

const HASH_ITERATIONS = 210_000;
const HASH_KEY_LENGTH = 32;
const HASH_DIGEST = 'sha256';

export class AuthStore {
  constructor({ filePath = path.join(process.cwd(), 'data', 'accounts.local.json') } = {}) {
    this.filePath = filePath;
  }

  async register({ displayName, username, password }) {
    const normalizedUsername = normalizeUsername(username);
    const cleanDisplayName = normalizeDisplayName(displayName, normalizedUsername);
    validatePassword(password);

    const db = await this.#read();
    if (db.users.some((user) => user.username === normalizedUsername)) {
      const error = new Error('That username is already registered.');
      error.statusCode = 409;
      throw error;
    }

    const role = db.users.length === 0 ? 'admin' : 'user';
    const user = {
      id: crypto.randomUUID(),
      username: normalizedUsername,
      displayName: cleanDisplayName,
      role,
      passwordHash: await hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    await this.#write(db);
    return publicUser(user);
  }

  async verifyLogin({ username, password }) {
    const normalizedUsername = normalizeUsername(username);
    validatePassword(password);

    const db = await this.#read();
    const user = db.users.find((candidate) => candidate.username === normalizedUsername);

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      const error = new Error('Invalid username or password.');
      error.statusCode = 401;
      throw error;
    }

    return publicUser(user);
  }

  async getUserById(id) {
    if (!id) {
      return undefined;
    }

    const db = await this.#read();
    const user = db.users.find((candidate) => candidate.id === id);
    return user ? publicUser(user) : undefined;
  }

  async stats() {
    const db = await this.#read();
    return {
      userCount: db.users.length,
      hasAdmin: db.users.some((user) => user.role === 'admin'),
    };
  }

  async #read() {
    try {
      const raw = await readFile(this.filePath, 'utf8');
      const db = JSON.parse(raw);

      if (!db || !Array.isArray(db.users)) {
        throw new Error('accounts.local.json must contain a users array.');
      }

      return db;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return { users: [] };
      }

      if (error instanceof SyntaxError) {
        throw new Error(`accounts.local.json is not valid JSON: ${error.message}`);
      }

      throw error;
    }
  }

  async #write(db) {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(db, null, 2)}\n`, { mode: 0o600 });
  }
}

export function normalizeUsername(username) {
  if (typeof username !== 'string') {
    throwFieldError('Username is required.');
  }

  const normalized = username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(normalized)) {
    throwFieldError('Username must be 3-32 characters and use letters, numbers, dots, dashes, or underscores.');
  }

  return normalized;
}

export function normalizeDisplayName(displayName, fallback) {
  if (typeof displayName !== 'string' || displayName.trim() === '') {
    return fallback;
  }

  const clean = displayName.trim().replace(/\s+/g, ' ');
  if (clean.length > 60) {
    throwFieldError('Display name must be 60 characters or fewer.');
  }

  return clean;
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throwFieldError('Password must be at least 8 characters.');
  }
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('base64url');
  const derived = await pbkdf2(password, salt);
  return `pbkdf2$${HASH_DIGEST}$${HASH_ITERATIONS}$${salt}$${derived}`;
}

export async function verifyPassword(password, storedHash) {
  const [scheme, digest, iterations, salt, expected] = String(storedHash).split('$');
  if (scheme !== 'pbkdf2' || digest !== HASH_DIGEST || Number(iterations) !== HASH_ITERATIONS || !salt || !expected) {
    return false;
  }

  const actual = await pbkdf2(password, salt);
  return timingSafeEqual(actual, expected);
}

function pbkdf2(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, HASH_DIGEST, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key.toString('base64url'));
    });
  });
}

function timingSafeEqual(actual, expected) {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function throwFieldError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  throw error;
}
