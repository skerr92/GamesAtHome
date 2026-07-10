import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createConstellationStory,
  normalizeConstellationStory,
  normalizeConstellationTheme,
  normalizeStarSelection,
} from '../src/constellationStoriesGame.js';

test('normalizeConstellationTheme accepts known themes and custom fallbacks', () => {
  assert.equal(normalizeConstellationTheme('forest friends'), 'Forest friends');
  assert.equal(normalizeConstellationTheme('Moon parade'), 'Moon parade');
  assert.equal(normalizeConstellationTheme(''), 'Brave helpers');
});

test('normalizeStarSelection accepts 3 to 7 unique stars', () => {
  const stars = normalizeStarSelection([
    { id: 'A', x: -10, y: 0 },
    { id: 'B', x: 1.2, y: 2.4 },
    { id: 'A', x: 2, y: 2 },
    { id: 'C', x: 12, y: -12 },
  ]);

  assert.equal(stars.length, 3);
  assert.deepEqual(stars[0], { id: 'A', x: -5, y: 0 });
  assert.deepEqual(stars[2], { id: 'C', x: 5, y: -3.5 });
});

test('normalizeStarSelection rejects too few or too many stars', () => {
  assert.throws(() => normalizeStarSelection([{ id: 'A' }, { id: 'B' }]), /Choose 3 to 7 stars/);
  assert.throws(
    () => normalizeStarSelection(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({ id }))),
    /Choose 3 to 7 stars/,
  );
});

test('createConstellationStory prompts for a kid-friendly constellation myth', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      return {
        title: 'The Helpful Kite',
        story: 'Three bright stars tied a silver string across the sky so a lost kite could find its way home. Each star blinked at the next, and soon the kite danced gently above every sleepy rooftop.',
        message: 'A kind path can guide a friend home.',
      };
    },
  };

  const story = await createConstellationStory(llmClient, {
    theme: 'Brave helpers',
    stars: [
      { id: 'Lyra', x: -1, y: 0 },
      { id: 'Mira', x: 0, y: 1 },
      { id: 'Vega', x: 1, y: 0 },
    ],
  });

  assert.equal(story.title, 'The Helpful Kite');
  assert.equal(story.starCount, 3);
  assert.match(calls[0].system, /kid-friendly/);
  assert.match(calls[0].user, /connected 3 stars/);
  assert.match(calls[0].user, /Return exactly this JSON object/);
});

test('createConstellationStory retries with a simpler prompt after malformed JSON errors', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      if (calls.length === 1) {
        const error = new Error('The LLM returned malformed JSON that GamesAtHome could not repair.');
        error.statusCode = 502;
        throw error;
      }

      return {
        name: 'The Lantern Loop',
        constellationStory: 'The connected stars made a little loop of lanterns above the hill. Each one blinked softly so bedtime walkers could imagine a friendly path home.',
        moral: 'Gentle lights can make the dark feel kind.',
      };
    },
  };

  const story = await createConstellationStory(llmClient, {
    theme: 'Kindness quest',
    stars: [
      { id: 'Lyra', x: -1, y: 0 },
      { id: 'Mira', x: 0, y: 1 },
      { id: 'Vega', x: 1, y: 0 },
    ],
  });

  assert.equal(calls.length, 2);
  assert.match(calls[1].user, /2 short sentences/);
  assert.equal(story.title, 'The Lantern Loop');
  assert.match(story.story, /loop of lanterns/);
  assert.equal(story.message, 'Gentle lights can make the dark feel kind.');
});

test('createConstellationStory falls back locally if both LLM story attempts fail', async () => {
  const llmClient = {
    async generateJson() {
      const error = new Error('LLM response did not include JSON content.');
      error.statusCode = 502;
      throw error;
    },
  };

  const story = await createConstellationStory(llmClient, {
    theme: 'Ocean dreams',
    stars: [
      { id: 'A', x: -1, y: 0 },
      { id: 'B', x: 0, y: 1 },
      { id: 'C', x: 1, y: 0 },
    ],
  });

  assert.equal(story.title, 'Ocean dreams Stars');
  assert.equal(story.starCount, 3);
  assert.match(story.story, /twinkled awake/);
});

test('normalizeConstellationStory supplies safe fallback text', () => {
  const story = normalizeConstellationStory({}, {
    theme: 'Ocean dreams',
    stars: [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
  });

  assert.equal(story.title, 'Ocean dreams Stars');
  assert.match(story.story, /twinkled awake/);
  assert.equal(story.message, 'Small lights shine brighter together.');
});
