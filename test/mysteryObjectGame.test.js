import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerMysteryQuestion,
  normalizeMysteryAnswer,
  normalizeMysteryObject,
  publicMysteryState,
  revealMysteryAnswerWhenDone,
  startMysteryObject,
} from '../src/mysteryObjectGame.js';

test('startMysteryObject creates a kid-friendly hidden object', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      return {
        object: 'banana',
        category: 'Food',
        openingClue: 'It is something you might pack in a lunch.',
      };
    },
  };

  const game = await startMysteryObject(llmClient, { category: 'Food' });

  assert.equal(game.object, 'banana');
  assert.equal(game.category, 'Food');
  assert.equal(game.questionsRemaining, 20);
  assert.equal(game.solved, false);
  assert.match(calls[0].user, /yes\/no questions/);
  assert.match(calls[0].user, /Do not include the object name/);
});

test('publicMysteryState hides the object until solved or out of questions', () => {
  const game = {
    id: 'game-1',
    object: 'soccer ball',
    category: 'Toys and games',
    openingClue: 'It is round.',
    history: [],
    questionsRemaining: 3,
    solved: false,
  };

  assert.equal(publicMysteryState(game).object, undefined);

  game.solved = true;
  assert.equal(publicMysteryState(game).object, 'soccer ball');

  game.solved = false;
  game.questionsRemaining = 0;
  assert.equal(publicMysteryState(game).object, 'soccer ball');
});

test('answerMysteryQuestion asks the model not to reveal the object before a correct guess', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      return {
        answer: 'Yes, it is usually yellow.',
        answerType: 'yes',
        solved: false,
      };
    },
  };

  const answer = await answerMysteryQuestion(llmClient, {
    object: 'banana',
    category: 'Food',
    history: [],
  }, 'Is it yellow?');

  assert.deepEqual(answer, {
    answer: 'Yes, it is usually yellow.',
    answerType: 'yes',
    solved: false,
  });
  assert.match(calls[0].user, /do not reveal the object name/);
  assert.match(calls[0].user, /set solved to true/);
});

test('normalizeMysteryObject and normalizeMysteryAnswer keep usable fallbacks', () => {
  assert.deepEqual(normalizeMysteryObject({ secretObject: 'kite' }, 'Nature'), {
    object: 'kite',
    category: 'Nature',
    openingClue: 'It belongs in the category "Nature". Ask yes-or-no questions to narrow it down.',
    history: [],
    questionsRemaining: 20,
    solved: false,
  });

  assert.deepEqual(normalizeMysteryAnswer({ response: 'Maybe.', type: 'sometimes', solved: 'true' }), {
    answer: 'Maybe.',
    answerType: 'maybe',
    solved: true,
  });
});

test('normalizeMysteryObject replaces clues that reveal the object', () => {
  assert.equal(
    normalizeMysteryObject({
      object: 'banana',
      category: 'Food',
      openingClue: 'It is a yellow banana you can eat.',
    }).openingClue,
    'It belongs in the category "Food". Ask yes-or-no questions to narrow it down.',
  );

  assert.equal(
    normalizeMysteryObject({
      object: 'soccer ball',
      category: 'Toys and games',
      openingClue: 'This ball is kicked outside.',
    }).openingClue,
    'It belongs in the category "Toys and games". Ask yes-or-no questions to narrow it down.',
  );
});

test('revealMysteryAnswerWhenDone appends the object only after questions run out', () => {
  const game = {
    object: 'soccer ball',
    questionsRemaining: 1,
  };
  const answer = {
    answer: 'No, it is not usually found in a kitchen.',
    solved: false,
  };

  assert.equal(revealMysteryAnswerWhenDone(game, answer), 'No, it is not usually found in a kitchen.');

  game.questionsRemaining = 0;
  assert.equal(
    revealMysteryAnswerWhenDone(game, answer),
    'No, it is not usually found in a kitchen. The mystery object was soccer ball.',
  );
});
