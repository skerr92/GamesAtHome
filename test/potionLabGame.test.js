import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blendIngredientColors,
  mixPotion,
  normalizeIngredientSelection,
  normalizePotionResult,
  POTION_INGREDIENTS,
} from '../src/potionLabGame.js';

test('normalizeIngredientSelection accepts 2 or 3 known ingredients', () => {
  const selected = normalizeIngredientSelection(['moonberry', 'cloudmint', 'moonberry']);

  assert.ok(POTION_INGREDIENTS.length >= 10);
  assert.equal(selected.length, 2);
  assert.equal(selected[0].name, 'Moonberry');
  assert.equal(selected[1].name, 'Cloudmint');
});

test('normalizeIngredientSelection rejects unknown or wrong counts', () => {
  assert.throws(() => normalizeIngredientSelection(['moonberry']), /Choose 2 or 3 ingredients/);
  assert.throws(
    () => normalizeIngredientSelection(['moonberry', 'cloudmint', 'sparkle-salt', 'giggle-fern']),
    /Choose 2 or 3 ingredients/,
  );
  assert.throws(() => normalizeIngredientSelection(['moonberry', 'not-real']), /potion shelf/);
});

test('mixPotion asks the model for a kid-friendly pretend result', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      return {
        name: 'Bouncy Cloud Brew',
        effect: 'Makes pretend clouds bounce around the room.',
        description: 'The potion turns fizzy and hums a tiny parade song.',
        color: '#aabbcc',
      };
    },
  };

  const potion = await mixPotion(llmClient, { ingredients: ['moonberry', 'cloudmint'] });

  assert.equal(potion.name, 'Bouncy Cloud Brew');
  assert.equal(potion.color, '#aabbcc');
  assert.equal(potion.ingredients.length, 2);
  assert.match(calls[0].system, /kid-friendly/);
  assert.match(calls[0].user, /Do not mention danger/);
});

test('normalizePotionResult falls back to safe values and blended color', () => {
  const selected = POTION_INGREDIENTS.slice(0, 2);
  const potion = normalizePotionResult({ name: '', color: 'purple' }, selected);

  assert.equal(potion.name, 'Moonberry Potion');
  assert.equal(potion.color, blendIngredientColors(selected));
  assert.match(potion.description, /cheerful shimmer/);
});
