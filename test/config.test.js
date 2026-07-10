import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLocalConfig } from '../src/config.js';

test('loadLocalConfig requires LLM endpoint and model name', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'games-at-home-config-'));

  try {
    await writeFile(path.join(dir, 'secrets.local.json'), JSON.stringify({ LLM_ENDPOINT: 'http://localhost:11434' }));
    await assert.rejects(() => loadLocalConfig({ rootDir: dir }), /MODEL_NAME/);

    await writeFile(
      path.join(dir, 'secrets.local.json'),
      JSON.stringify({ LLM_ENDPOINT: 'http://localhost:11434', MODEL_NAME: 'llama3.1' }),
    );

    const config = await loadLocalConfig({ rootDir: dir });
    assert.equal(config.llmEndpoint, 'http://localhost:11434');
    assert.equal(config.modelName, 'llama3.1');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
