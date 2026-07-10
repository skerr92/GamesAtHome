import test from 'node:test';
import assert from 'node:assert/strict';
import { chatUrl, normalizeFetchError, parseJsonContent, repairJsonSyntax } from '../src/llmClient.js';
import {
  generateQuestions,
  normalizeFacts,
  normalizeQuestionPrompt,
  normalizeQuestions,
  normalizeSingleTopic,
  normalizeTopics,
} from '../src/wrongAnswersGame.js';

test('chatUrl targets the Ollama chat endpoint', () => {
  assert.equal(chatUrl('http://localhost:11434'), 'http://localhost:11434/api/chat');
  assert.equal(chatUrl('http://localhost:11434/api/chat'), 'http://localhost:11434/api/chat');
  assert.equal(chatUrl('http://localhost:3000/api/requests'), 'http://localhost:3000/api/requests');
});

test('parseJsonContent accepts plain JSON or JSON wrapped in text', () => {
  assert.deepEqual(parseJsonContent('{"topics":["a","b","c"]}'), { topics: ['a', 'b', 'c'] });
  assert.deepEqual(parseJsonContent('Here it is:\n{"topics":["a","b","c"]}'), { topics: ['a', 'b', 'c'] });
});

test('parseJsonContent repairs common small-model JSON mistakes', () => {
  assert.deepEqual(parseJsonContent('```json\n{"topics":["a" "b","c",]}\n```'), { topics: ['a', 'b', 'c'] });
  assert.deepEqual(parseJsonContent('{"questions":[{"prompt":"A?","answers":[]} {"prompt":"B?","answers":[]}]}'), {
    questions: [
      { prompt: 'A?', answers: [] },
      { prompt: 'B?', answers: [] },
    ],
  });
  assert.deepEqual(parseJsonContent('{"topics":["a","b","c"]'), { topics: ['a', 'b', 'c'] });
});

test('repairJsonSyntax inserts missing commas between adjacent JSON elements', () => {
  assert.equal(repairJsonSyntax('{"topics":["a" "b"]}'), '{"topics":["a","b"]}');
  assert.equal(repairJsonSyntax('{"items":[{"a":1} {"b":2}]}'), '{"items":[{"a":1},{"b":2}]}');
});

test('normalizeTopics requires 3 topics and caps at 4', () => {
  assert.deepEqual(normalizeTopics({ topics: ['A', 'B', 'C', 'D', 'E'] }), ['A', 'B', 'C', 'D']);
  assert.throws(() => normalizeTopics({ topics: ['A', 'B'] }), /at least 3 topics/);
});

test('normalizeSingleTopic keeps one replacement topic', () => {
  assert.equal(normalizeSingleTopic({ topic: 'Backyard Science' }), 'Backyard Science');
  assert.equal(normalizeSingleTopic({ topic: 'ok' }), undefined);
});

test('normalizeQuestions keeps 4 questions with ranked answers', () => {
  const questions = Array.from({ length: 6 }, (_, index) => ({
    question: `Prompt ${index + 1}?`,
    answers: [
      { answer: 'fourth', rank: 4 },
      { answer: 'first', rank: 1 },
      { answer: 'third', rank: 3 },
      { answer: 'second', rank: 2 },
    ],
  }));

  const normalized = normalizeQuestions({ questions }, 'Snack Science');

  assert.equal(normalized.length, 4);
  assert.equal(normalized[0].id, 'q-1');
  assert.equal(normalized[0].prompt, 'Prompt 1?');
  assert.deepEqual(normalized[0].answers.map((answer) => answer.text), ['first', 'second', 'third', 'fourth']);
  assert.deepEqual(normalized[0].answers.map((answer) => answer.rank), [1, 2, 3, 4]);
});

test('normalizeQuestions dedupes prompts before enforcing the batch size', () => {
  const questions = [
    questionFixture('Same prompt?'),
    questionFixture('Same prompt!'),
    ...Array.from({ length: 3 }, (_, index) => questionFixture(`Prompt ${index + 1}?`)),
  ];

  const normalized = normalizeQuestions({ questions }, 'Snack Science');

  assert.equal(normalized.length, 4);
  assert.equal(normalized[0].prompt, 'Same prompt?');
});

test('normalizeFacts accepts facts or subtopics and dedupes them', () => {
  assert.deepEqual(normalizeFacts({ facts: ['Mars', 'Mars!', 'Jupiter'] }), ['Mars', 'Jupiter']);
  assert.deepEqual(normalizeFacts({ subtopics: ['snack gravity', 'field trip maps'] }), ['snack gravity', 'field trip maps']);
});

test('normalizeQuestionPrompt keeps one reasonable prompt', () => {
  assert.deepEqual(normalizeQuestionPrompt({ question: 'What should you never pack for a moon picnic?' }), {
    prompt: 'What should you never pack for a moon picnic?',
  });
  assert.equal(normalizeQuestionPrompt({ question: 'Short?' }), undefined);
});

test('generateQuestions builds a batch from facts, one-question calls, and answer calls', async () => {
  const calls = [];
  const llmClient = {
    async generateJson(request) {
      calls.push(request);
      if (request.user.includes('distinct facts or subtopics')) {
        return { facts: ['moon picnic', 'rocket shoes', 'alien etiquette', 'zero gravity soup'] };
      }

      if (request.user.includes('Create exactly one question')) {
        const fact = request.user.match(/Source fact or subtopic: "([^"]+)"/)?.[1];
        return { prompt: `What is the worst possible plan for ${fact}?` };
      }

      if (request.user.includes('Create exactly 4 plausible answer choices')) {
        return answersFixture();
      }

      throw new Error(`Unexpected request: ${request.user}`);
    },
  };

  const game = await generateQuestions(llmClient, 'Snack Science', {
    existingPrompts: ['Existing prompt?'],
  });

  assert.equal(calls.length, 9);
  assert.equal(game.questions.length, 4);
  assert.equal(game.topic, 'Snack Science');
  assert.deepEqual(game.questions.map((question) => question.prompt), [
    'What is the worst possible plan for moon picnic?',
    'What is the worst possible plan for rocket shoes?',
    'What is the worst possible plan for alien etiquette?',
    'What is the worst possible plan for zero gravity soup?',
  ]);
  assert.deepEqual([...new Set(game.questions.map((question) => question.topic))], ['Snack Science']);
  assert.deepEqual(game.questions[0].answers.map((answer) => answer.rank), [1, 2, 3, 4]);
  assert.match(calls[0].user, /Avoid facts that would lead to these already-used prompts/);
  assert.match(calls.at(-1).user, /rank 1 answer must be the only incorrect answer/);
  assert.match(calls.at(-1).user, /ranks 2, 3, and 4 only on answers that are factually true/);
});

test('generateQuestions keeps 2 questions when a topic has enough playable material', async () => {
  const llmClient = {
    async generateJson(request) {
      if (request.user.includes('distinct facts or subtopics')) {
        return { facts: ['good fact 1', 'good fact 2'] };
      }

      if (request.user.includes('Create exactly one question')) {
        const fact = request.user.match(/Source fact or subtopic: "([^"]+)"/)?.[1];
        return { prompt: `Which statement is false about ${fact}?` };
      }

      if (request.user.includes('Create exactly 4 plausible answer choices')) {
        return answersFixture();
      }

      throw new Error(`Unexpected request: ${request.user}`);
    },
  };

  const game = await generateQuestions(llmClient, 'Snack Science');

  assert.equal(game.questions.length, 2);
  assert.equal(game.topicExhausted, true);
});

test('generateQuestions pivots to a new topic when fewer than 2 questions work', async () => {
  let factCalls = 0;
  const llmClient = {
    async generateJson(request) {
      if (request.user.includes('not producing enough unique questions')) {
        return { topic: 'Backyard Science' };
      }

      if (request.user.includes('distinct facts or subtopics')) {
        factCalls += 1;
        return factCalls === 1
          ? { facts: ['bad fact', 'good fact 1'] }
          : { facts: ['yard fact 1', 'yard fact 2', 'yard fact 3'] };
      }

      if (request.user.includes('Create exactly one question')) {
        const fact = request.user.match(/Source fact or subtopic: "([^"]+)"/)?.[1];
        return { prompt: fact === 'bad fact' ? 'Tiny?' : `Which statement is false about ${fact}?` };
      }

      if (request.user.includes('Create exactly 4 plausible answer choices')) {
        return answersFixture();
      }

      throw new Error(`Unexpected request: ${request.user}`);
    },
  };

  const game = await generateQuestions(llmClient, 'Snack Science');

  assert.equal(game.questions.length, 4);
  assert.equal(game.topic, 'Backyard Science');
  assert.deepEqual(game.questions.map((question) => question.topic), [
    'Snack Science',
    'Backyard Science',
    'Backyard Science',
    'Backyard Science',
  ]);
});

test('generateQuestions accepts 2-4 valid questions from one topic without forcing a full batch', async () => {
  let factCalls = 0;
  const llmClient = {
    async generateJson(request) {
      if (request.user.includes('distinct facts or subtopics')) {
        factCalls += 1;
        return factCalls === 1
          ? { facts: ['bad fact', 'good fact 1', 'good fact 2', 'good fact 3'] }
          : { facts: ['good fact 4'] };
      }

      if (request.user.includes('Create exactly one question')) {
        const fact = request.user.match(/Source fact or subtopic: "([^"]+)"/)?.[1];
        return { prompt: fact === 'bad fact' ? 'Tiny?' : `Which statement is false about ${fact}?` };
      }

      if (request.user.includes('Create exactly 4 plausible answer choices')) {
        return answersFixture();
      }

      throw new Error(`Unexpected request: ${request.user}`);
    },
  };

  const game = await generateQuestions(llmClient, 'Snack Science');

  assert.equal(factCalls, 1);
  assert.equal(game.questions.length, 3);
  assert.equal(game.topicExhausted, true);
  assert.equal(game.questions.at(-1).prompt, 'Which statement is false about good fact 3?');
});

test('generateQuestions fails clearly when staged generation cannot produce 4 valid questions', async () => {
  const llmClient = {
    async generateJson(request) {
      if (request.user.includes('distinct facts or subtopics')) {
        return { facts: ['fact one'] };
      }

      if (request.user.includes('Create exactly one question')) {
        return { prompt: 'Tiny?' };
      }

      return answersFixture();
    },
  };

  await assert.rejects(
    () => generateQuestions(llmClient, 'Snack Science'),
    /only produced 0 new unique questions after trying 3 topics/,
  );
});

test('normalizeFetchError explains HTTPS to HTTP endpoint mismatches', () => {
  const error = normalizeFetchError(
    new TypeError('fetch failed', {
      cause: Object.assign(new Error('wrong version number'), {
        code: 'ERR_SSL_WRONG_VERSION_NUMBER',
        reason: 'wrong version number',
      }),
    }),
    'https://localhost:11434',
  );

  assert.equal(error.statusCode, 502);
  assert.equal(error.isOperational, true);
  assert.match(error.message, /speaking plain HTTP/);
});

function questionFixture(prompt) {
  return {
    question: prompt,
    answers: [
      { answer: 'false answer', rank: 1 },
      { answer: 'true answer two', rank: 2 },
      { answer: 'true answer three', rank: 3 },
      { answer: 'true answer four', rank: 4 },
    ],
  };
}

function answersFixture() {
  return {
    answers: [
      { text: 'false answer', rank: 1 },
      { text: 'true answer two', rank: 2 },
      { text: 'true answer three', rank: 3 },
      { text: 'true answer four', rank: 4 },
    ],
  };
}
