import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_PORT = 5177;

export async function loadLocalConfig({ rootDir = process.cwd() } = {}) {
  const secretsPath = path.join(rootDir, 'secrets.local.json');
  let raw;

  try {
    raw = await readFile(secretsPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('Missing secrets.local.json. Copy secrets.local.example.json and set LLM_ENDPOINT and MODEL_NAME.');
    }

    throw error;
  }

  let secrets;
  try {
    secrets = JSON.parse(raw);
  } catch (error) {
    throw new Error(`secrets.local.json is not valid JSON: ${error.message}`);
  }

  if (!secrets || typeof secrets !== 'object' || Array.isArray(secrets)) {
    throw new Error('secrets.local.json must contain a JSON object.');
  }

  if (typeof secrets.LLM_ENDPOINT !== 'string' || secrets.LLM_ENDPOINT.trim() === '') {
    throw new Error('secrets.local.json must include a non-empty LLM_ENDPOINT string.');
  }

  if (typeof secrets.MODEL_NAME !== 'string' || secrets.MODEL_NAME.trim() === '') {
    throw new Error('secrets.local.json must include a non-empty MODEL_NAME string.');
  }

  return {
    llmEndpoint: secrets.LLM_ENDPOINT.trim(),
    modelName: secrets.MODEL_NAME.trim(),
    port: parsePort(process.env.PORT ?? secrets.PORT),
    sessionSecret: parseSecret(secrets.SESSION_SECRET),
  };
}

function parsePort(value) {
  if (value === undefined || value === null || value === '') {
    return DEFAULT_PORT;
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT in secrets.local.json must be an integer between 1 and 65535.');
  }

  return port;
}

function parseSecret(value) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'string' || value.length < 24) {
    throw new Error('SESSION_SECRET in secrets.local.json must be at least 24 characters when provided.');
  }

  return value;
}
