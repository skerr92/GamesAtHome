import test from 'node:test';
import assert from 'node:assert/strict';
import {
  continueTextAdventure,
  normalizeAdventureTurn,
  publicAdventureState,
  startTextAdventure,
} from '../src/textAdventureGame.js';

test('startTextAdventure creates a kid-friendly story with two choices', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      if (request.user.includes('Return choices only')) {
        return choicesFixture(['Follow the fireflies to the left', 'Ask the bridge for advice']);
      }

      return storyFixture('Mira found a glowing map beside a tiny bridge. It shimmered when she held it up to the moonlight, and two friendly fireflies blinked in different directions.');
    },
  };

  const game = await startTextAdventure(llmClient, {
    theme: 'Enchanted forest',
    adventurerName: 'Mira',
    characterType: 'kind mapmaker',
  });

  assert.equal(game.theme, 'Enchanted forest');
  assert.equal(game.adventurerName, 'Mira');
  assert.equal(game.characterType, 'kind mapmaker');
  assert.equal(game.turnsRemaining, 12);
  assert.equal(game.current.choices.length, 2);
  assert.equal(calls.length, 2);
  assert.match(calls[0].user, /one short paragraph/);
  assert.doesNotMatch(calls[0].user, /exactly two short next-action choices/);
  assert.match(calls[1].user, /Return choices only/);
});

test('continueTextAdventure records the selected choice and returns public state', async () => {
  const llmClient = {
    async generateJson(request) {
      if (request.user.includes('Return choices only')) {
        return choicesFixture(['Step into the map room', 'Look for a doorbell']);
      }

      return storyFixture('Mira followed the fireflies to a mossy door. The door hummed a gentle tune and opened just wide enough to show a room full of maps.');
    },
  };
  const game = {
    id: 'adventure-1',
    theme: 'Enchanted forest',
    adventurerName: 'Mira',
    characterType: 'kind mapmaker',
    turnsRemaining: 12,
    ended: false,
    current: adventureFixture('Start paragraph with enough words to be useful.', ['Go left', 'Go right']),
    history: [adventureFixture('Start paragraph with enough words to be useful.', ['Go left', 'Go right'])],
  };

  await continueTextAdventure(llmClient, game, 'a');
  const state = publicAdventureState(game);

  assert.equal(game.turnsRemaining, 11);
  assert.equal(game.history.at(-1).selectedChoice, 'Go left');
  assert.equal(state.gameId, 'adventure-1');
  assert.equal(state.choices.length, 2);
  assert.equal(state.ended, false);
});

test('continueTextAdventure can end on the final turn', async () => {
  const llmClient = {
    async generateJson() {
      return storyFixture('Mira placed the final star on the map, and every path glowed warmly. The forest cheered in rustling leaves as she found the way home.');
    },
  };
  const game = {
    theme: 'Enchanted forest',
    adventurerName: 'Mira',
    characterType: 'kind mapmaker',
    turnsRemaining: 1,
    ended: false,
    current: adventureFixture('Start paragraph with enough words to be useful.', ['Finish the map', 'Rest by the tree']),
    history: [adventureFixture('Start paragraph with enough words to be useful.', ['Finish the map', 'Rest by the tree'])],
  };

  await continueTextAdventure(llmClient, game, 'a');

  assert.equal(game.turnsRemaining, 0);
  assert.equal(game.ended, true);
  assert.deepEqual(publicAdventureState(game).choices, []);
});

test('normalizeAdventureTurn requires exactly two choices unless ending', () => {
  assert.throws(
    () => normalizeAdventureTurn({ story: 'A useful paragraph appears here.', choices: [{ text: 'Only one' }] }),
    /exactly 2 choices/,
  );
  assert.deepEqual(
    normalizeAdventureTurn({ story: 'A useful ending paragraph appears here.', choices: [], ended: true }, { allowEnding: true }),
    {
      story: 'A useful ending paragraph appears here.',
      choices: [],
      ended: true,
    },
  );
});

function adventureFixture(story, choices) {
  return {
    story,
    choices: choicesFixture(choices).choices,
    ended: false,
  };
}

function storyFixture(story) {
  return { story };
}

function choicesFixture(choices) {
  return {
    choices: choices.map((text, index) => ({ id: ['a', 'b'][index], text })),
  };
}
