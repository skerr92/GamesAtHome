import crypto from 'node:crypto';

const MAX_QUESTIONS = 20;
const CATEGORY_OPTIONS = ['Animals', 'Food', 'Household things', 'Nature', 'Toys and games'];

const objectSystemPrompt = [
  'You design kid-friendly guessing games for families.',
  'Choose familiar, concrete mystery objects that can be guessed through yes/no questions.',
  'Opening clues must never include the object name, a plural of the object name, or an obvious synonym.',
  'Avoid scary, adult, political, brand-specific, abstract, or overly obscure objects.',
  'Return only JSON. Do not include markdown.',
].join(' ');

const answerSystemPrompt = [
  'You are the answer keeper for a kid-friendly mystery object guessing game.',
  'You must answer questions about the secret object truthfully without revealing the object name unless the player guessed it correctly or the game is over.',
  'Keep answers short, warm, and clear for kids.',
  'Return only JSON. Do not include markdown.',
].join(' ');

export function createMysteryStore() {
  const games = new Map();

  return {
    create(game) {
      const id = crypto.randomUUID();
      games.set(id, game);
      return id;
    },
    get(id) {
      return games.get(id);
    },
    delete(id) {
      games.delete(id);
    },
  };
}

export async function startMysteryObject(llmClient, { category } = {}) {
  const cleanCategory = normalizeCategory(category);
  const data = await llmClient.generateJson({
    system: objectSystemPrompt,
    user: [
      `Choose one mystery object${cleanCategory ? ` in the category "${cleanCategory}"` : ''}.`,
      'The object should be familiar to kids and answerable through yes/no questions.',
      'Create one gentle opening clue that helps players begin without giving the object away.',
      'The opening clue must describe only a broad category, place, material, use, or sensory hint.',
      'Do not include the object name or words from the object name in the opening clue.',
      'Bad clue: for object "banana", "It is a yellow banana." Good clue: "It is something you might find in a kitchen."',
      'Use this JSON shape:',
      '{"object":"secret object","category":"category","openingClue":"short clue"}',
    ].join(' '),
    temperature: 0.85,
  });

  return normalizeMysteryObject(data, cleanCategory);
}

export async function answerMysteryQuestion(llmClient, game, question) {
  const cleanQuestion = normalizeQuestion(question);
  const data = await llmClient.generateJson({
    system: answerSystemPrompt,
    user: [
      `Secret object: "${game.object}".`,
      `Category: "${game.category}".`,
      game.history.length ? `Previous questions and answers: ${formatHistory(game.history)}.` : '',
      `Player question or guess: "${cleanQuestion}".`,
      'If the player guessed the exact object or a very common synonym, set solved to true and say they got it.',
      'If the player did not guess correctly, set solved to false and do not reveal the object name.',
      'Answer yes/no questions with answerType "yes", "no", or "maybe". Use "guess" when responding to a guess.',
      'Use this JSON shape:',
      '{"answer":"short answer","answerType":"yes","solved":false}',
    ].filter(Boolean).join(' '),
    temperature: 0.35,
  });

  return normalizeMysteryAnswer(data);
}

export function publicMysteryState(game) {
  const done = game.solved || game.questionsRemaining <= 0;
  return {
    gameId: game.id,
    category: game.category,
    openingClue: game.openingClue,
    questionsRemaining: game.questionsRemaining,
    history: game.history,
    solved: game.solved,
    object: done ? game.object : undefined,
  };
}

export function revealMysteryAnswerWhenDone(game, answer) {
  if (answer.solved || game.questionsRemaining > 0) {
    return answer.answer;
  }

  const object = String(game.object ?? '').trim();
  if (!object || answer.answer.toLowerCase().includes(object.toLowerCase())) {
    return answer.answer;
  }

  return `${answer.answer} The mystery object was ${object}.`;
}

export function normalizeCategory(category) {
  const cleanCategory = String(category ?? '').trim();
  if (!cleanCategory || cleanCategory.toLowerCase() === 'surprise me') {
    return '';
  }

  if (CATEGORY_OPTIONS.some((option) => option.toLowerCase() === cleanCategory.toLowerCase())) {
    return cleanCategory.slice(0, 40);
  }

  return cleanCategory.slice(0, 40);
}

export function normalizeMysteryObject(data, fallbackCategory = '') {
  const object = String(data?.object ?? data?.secretObject ?? '').trim();
  const category = String(data?.category ?? fallbackCategory ?? 'Surprise me').trim();
  const openingClue = String(data?.openingClue ?? data?.clue ?? '').trim();

  if (!object || object.length < 3 || object.length > 80) {
    throw new Error('LLM response did not include a usable mystery object.');
  }

  return {
    object,
    category: category.slice(0, 60) || 'Surprise me',
    openingClue: safeOpeningClue(openingClue, object, category),
    history: [],
    questionsRemaining: MAX_QUESTIONS,
    solved: false,
  };
}

export function normalizeQuestion(question) {
  const cleanQuestion = String(question ?? '').trim();
  if (cleanQuestion.length < 2) {
    const error = new Error('Ask a question or make a guess first.');
    error.statusCode = 400;
    throw error;
  }

  return cleanQuestion.slice(0, 180);
}

export function normalizeMysteryAnswer(data) {
  const answer = String(data?.answer ?? data?.response ?? '').trim();
  const answerType = normalizeAnswerType(data?.answerType ?? data?.type);
  const solved = data?.solved === true || String(data?.solved).toLowerCase() === 'true';

  return {
    answer: answer.slice(0, 180) || (solved ? 'You got it!' : 'Good question. Try another one.'),
    answerType,
    solved,
  };
}

function normalizeAnswerType(value) {
  const cleanValue = String(value ?? '').toLowerCase();
  if (['yes', 'no', 'maybe', 'guess'].includes(cleanValue)) {
    return cleanValue;
  }

  return 'maybe';
}

function formatHistory(history) {
  return history
    .slice(-8)
    .map((entry) => `Q: ${entry.question} A: ${entry.answer}`)
    .join(' | ');
}

function safeOpeningClue(openingClue, object, category) {
  const cleanClue = String(openingClue ?? '').trim().slice(0, 160);
  if (!cleanClue || clueRevealsObject(cleanClue, object)) {
    return fallbackOpeningClue(category);
  }

  return cleanClue;
}

function clueRevealsObject(openingClue, object) {
  const clueWords = meaningfulWords(openingClue);
  return [...meaningfulWords(object)].some((word) => clueWords.has(word) || clueWords.has(`${word}s`));
}

function meaningfulWords(value) {
  return new Set(
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2 && !['the', 'and', 'with', 'for'].includes(word)),
  );
}

function fallbackOpeningClue(category) {
  const cleanCategory = String(category ?? '').trim();
  if (cleanCategory && cleanCategory.toLowerCase() !== 'surprise me') {
    return `It belongs in the category "${cleanCategory}". Ask yes-or-no questions to narrow it down.`;
  }

  return 'It is a familiar object. Ask yes-or-no questions to narrow it down.';
}
