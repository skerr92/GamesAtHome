import { createServer } from 'node:http';
import { access, readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AuthStore } from './authStore.js';
import { loadLocalConfig } from './config.js';
import { CONSTELLATION_THEMES, createConstellationStory } from './constellationStoriesGame.js';
import { OllamaClient } from './llmClient.js';
import {
  answerMysteryQuestion,
  createMysteryStore,
  publicMysteryState,
  revealMysteryAnswerWhenDone,
  startMysteryObject,
} from './mysteryObjectGame.js';
import {
  continueTextAdventure,
  createAdventureStore,
  publicAdventureState,
  startTextAdventure,
} from './textAdventureGame.js';
import { MOTION_RACER_THEMES } from './motionRacerGame.js';
import { mixPotion, POTION_INGREDIENTS } from './potionLabGame.js';
import { generateQuestions, generateTopics } from './wrongAnswersGame.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const threeBuildDir = path.join(rootDir, 'node_modules', 'three', 'build');
const sessions = new Map();

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const config = await loadLocalConfig({ rootDir });
await verifyRuntimeDependencies();
const authStore = new AuthStore({ filePath: path.join(rootDir, 'data', 'accounts.local.json') });
const llmClient = new OllamaClient({ endpoint: config.llmEndpoint, modelName: config.modelName });
const mysteryStore = createMysteryStore();
const adventureStore = createAdventureStore();
const sessionSecret = config.sessionSecret ?? crypto.randomBytes(32).toString('base64url');

if (!config.sessionSecret) {
  console.warn('SESSION_SECRET is not set. Sessions will reset when the server restarts.');
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

    if (url.pathname.startsWith('/api/')) {
      await routeApi(req, res, url);
      return;
    }

    await serveStatic(req, res, url);
  } catch (error) {
    logError(error);
    sendJson(res, error.statusCode ?? 500, { error: error.statusCode ? error.message : 'Internal server error.' });
  }
});

server.listen(config.port, () => {
  console.log(`GamesAtHome is running at http://localhost:${config.port}`);
});

async function verifyRuntimeDependencies() {
  try {
    await access(path.join(threeBuildDir, 'three.module.js'));
    await access(path.join(threeBuildDir, 'three.core.js'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('Missing npm dependencies. Run `npm install` before starting GamesAtHome.');
    }

    throw error;
  }
}

async function routeApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/status') {
    const stats = await authStore.stats();
    sendJson(res, 200, {
      configured: true,
      llmEndpointConfigured: Boolean(config.llmEndpoint),
      modelNameConfigured: Boolean(config.modelName),
      registrationMode: stats.userCount === 0 ? 'first-admin' : 'standard-user',
      ...stats,
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/me') {
    const user = await currentUser(req);
    sendJson(res, 200, { user });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/register') {
    const payload = await readJsonBody(req);
    const user = await authStore.register(payload);
    issueSession(res, user);
    sendJson(res, 201, { user });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/login') {
    const payload = await readJsonBody(req);
    const user = await authStore.verifyLogin(payload);
    issueSession(res, user);
    sendJson(res, 200, { user });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/logout') {
    const token = readSessionToken(req);
    if (token) {
      sessions.delete(token);
    }

    clearSession(res);
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/wrong-answers-only/topics') {
    await requireUser(req);
    const topics = await generateTopics(llmClient);
    sendJson(res, 200, { topics });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/wrong-answers-only/questions') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const game = await generateQuestions(llmClient, payload.topic, {
      existingPrompts: Array.isArray(payload.existingPrompts) ? payload.existingPrompts : [],
    });
    sendJson(res, 200, game);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/mystery-object/start') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const game = await startMysteryObject(llmClient, { category: payload.category });
    const id = mysteryStore.create(game);
    game.id = id;
    sendJson(res, 200, publicMysteryState(game));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/mystery-object/ask') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const game = mysteryStore.get(payload.gameId);
    if (!game) {
      const error = new Error('Mystery object game not found. Start a new round.');
      error.statusCode = 404;
      throw error;
    }

    if (game.solved || game.questionsRemaining <= 0) {
      sendJson(res, 200, publicMysteryState(game));
      return;
    }

    const answer = await answerMysteryQuestion(llmClient, game, payload.question);
    game.questionsRemaining = Math.max(0, game.questionsRemaining - 1);
    game.solved = answer.solved;
    const publicAnswer = revealMysteryAnswerWhenDone(game, answer);
    game.history.push({
      question: String(payload.question ?? '').trim().slice(0, 180),
      answer: publicAnswer,
      answerType: answer.answerType,
      solved: answer.solved,
    });
    sendJson(res, 200, publicMysteryState(game));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/text-adventure/start') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const game = await startTextAdventure(llmClient, payload);
    const id = adventureStore.create(game);
    game.id = id;
    sendJson(res, 200, publicAdventureState(game));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/text-adventure/choose') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const game = adventureStore.get(payload.gameId);
    if (!game) {
      const error = new Error('Text adventure not found. Start a new adventure.');
      error.statusCode = 404;
      throw error;
    }

    if (game.ended) {
      sendJson(res, 200, publicAdventureState(game));
      return;
    }

    await continueTextAdventure(llmClient, game, payload.choiceId);
    sendJson(res, 200, publicAdventureState(game));
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/games/potion-lab/ingredients') {
    await requireUser(req);
    sendJson(res, 200, { ingredients: POTION_INGREDIENTS });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/potion-lab/mix') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const potion = await mixPotion(llmClient, { ingredients: payload.ingredients });
    sendJson(res, 200, { potion });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/games/motion-racer/themes') {
    await requireUser(req);
    sendJson(res, 200, { themes: MOTION_RACER_THEMES });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/games/constellation-stories/themes') {
    await requireUser(req);
    sendJson(res, 200, { themes: CONSTELLATION_THEMES });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/games/constellation-stories/story') {
    await requireUser(req);
    const payload = await readJsonBody(req);
    const story = await createConstellationStory(llmClient, payload);
    sendJson(res, 200, { story });
    return;
  }

  sendJson(res, 404, { error: 'Not found.' });
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed.');
    return;
  }

  if (url.pathname.startsWith('/vendor/') && url.pathname.endsWith('.js')) {
    const vendorFile = path.normalize(path.join(threeBuildDir, path.basename(url.pathname)));
    if (!vendorFile.startsWith(threeBuildDir)) {
      sendText(res, 403, 'Forbidden.');
      return;
    }

    const body = await readFile(vendorFile);
    res.writeHead(200, {
      'Content-Type': contentTypes['.js'],
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  const routePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const decodedPath = decodeURIComponent(routePath);
  const filePath = path.normalize(path.join(publicDir, decodedPath));

  if (!filePath.startsWith(publicDir)) {
    sendText(res, 403, 'Forbidden.');
    return;
  }

  try {
    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': contentTypes[path.extname(filePath)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    res.end(body);
  } catch (error) {
    if (error.code === 'ENOENT') {
      const fallback = await readFile(path.join(publicDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': contentTypes['.html'], 'Cache-Control': 'no-store' });
      res.end(fallback);
      return;
    }

    throw error;
  }
}

async function currentUser(req) {
  const token = readSessionToken(req);
  if (!token) {
    return null;
  }

  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }

  return authStore.getUserById(session.userId) ?? null;
}

async function requireUser(req) {
  const user = await currentUser(req);
  if (!user) {
    const error = new Error('You need to log in first.');
    error.statusCode = 401;
    throw error;
  }

  return user;
}

function issueSession(res, user) {
  const token = crypto.randomBytes(32).toString('base64url');
  const signature = sign(token);
  sessions.set(token, {
    userId: user.id,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14,
  });

  setCookie(res, `gah_session=${token}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1209600`);
}

function clearSession(res) {
  setCookie(res, 'gah_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

function readSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie ?? '');
  const value = cookies.gah_session;
  if (!value) {
    return undefined;
  }

  const [token, signature] = value.split('.');
  if (!token || !signature || sign(token) !== signature) {
    return undefined;
  }

  return token;
}

function sign(value) {
  return crypto.createHmac('sha256', sessionSecret).update(value).digest('base64url');
}

function parseCookies(cookieHeader) {
  return Object.fromEntries(
    cookieHeader
      .split(';')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const index = entry.indexOf('=');
        return [entry.slice(0, index), entry.slice(index + 1)];
      }),
  );
}

function setCookie(res, value) {
  const existing = res.getHeader('Set-Cookie');
  const cookies = Array.isArray(existing) ? existing : existing ? [existing] : [];
  res.setHeader('Set-Cookie', [...cookies, value]);
}

async function readJsonBody(req) {
  let body = '';

  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10_000) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
  }

  try {
    return body ? JSON.parse(body) : {};
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': contentTypes['.json'],
    'Cache-Control': 'no-store',
  });
  res.end(`${JSON.stringify(payload)}\n`);
}

function sendText(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function logError(error) {
  if (error?.isOperational || error?.statusCode) {
    console.warn(error.message);
    return;
  }

  console.error(error);
}
