const TOPIC_COUNT = 4;
const QUESTION_BATCH_SIZE = 4;
const MIN_QUESTIONS_PER_TOPIC = 2;
const MAX_QUESTION_ATTEMPTS = 3;
const MAX_TOPIC_PIVOTS = 3;

const topicSystemPrompt = [
  'You design family-friendly party games for a living-room web app.',
  'Return only JSON. Do not include markdown.',
  'Use broad, kid-friendly real-world topics with checkable facts, not surreal, adult, scary, political, or overly niche categories.',
  'The JSON shape must be {"topics":["topic one","topic two","topic three","topic four"]}.',
].join(' ');

const questionsSystemPrompt = [
  'You write family-friendly trivia prompts for a game where players find the one false answer.',
  'Every question should have several equally plausible answer choices, but exactly one answer must be factually false.',
  'Return only JSON. Do not include markdown.',
].join(' ');

const answersSystemPrompt = [
  'You write family-friendly trivia answer choices.',
  'Create four plausible choices. Exactly one choice must be factually false; the other three must be factually true.',
  'Rank 1 is the only incorrect answer and the winning answer for this game.',
  'Ranks 2-4 must be true answers. Never put a true answer at rank 1.',
  'If you are not certain which answer is false, choose simpler facts instead.',
  'Return only JSON. Do not include markdown.',
].join(' ');

export async function generateTopics(llmClient) {
  const data = await llmClient.generateJson({
    system: topicSystemPrompt,
    user: [
      'Create 3-4 real topics for a fresh round of Wrong Answers Only.',
      'Topics should be broad and kid-friendly, like animals, dinosaurs, space, oceans, weather, foods, sports, music, inventions, plants, holidays, or world landmarks.',
      'Return JSON only.',
    ].join(' '),
    temperature: 1,
  });

  return normalizeTopics(data);
}

export async function generateQuestions(llmClient, topic, { existingPrompts = [] } = {}) {
  const originalTopic = normalizeSelectedTopic(topic);
  let activeTopic = originalTopic;
  const questions = [];
  const seenPrompts = new Set(existingPrompts.map(questionKey));
  const usedTopics = [activeTopic];

  for (let pivot = 0; pivot < MAX_TOPIC_PIVOTS && questions.length < QUESTION_BATCH_SIZE; pivot += 1) {
    const startCount = questions.length;
    const generated = await generateQuestionsForSingleTopic(llmClient, activeTopic, {
      count: QUESTION_BATCH_SIZE - questions.length,
      existingPrompts: [...existingPrompts, ...questions.map((candidate) => candidate.prompt)],
      seenPrompts,
    });

    for (const question of generated) {
      questions.push({
        ...question,
        id: `q-${questions.length + 1}`,
        topic: activeTopic,
      });
    }

    const addedForTopic = questions.length - startCount;
    if (questions.length >= QUESTION_BATCH_SIZE || addedForTopic >= MIN_QUESTIONS_PER_TOPIC) {
      break;
    }

    if (pivot >= MAX_TOPIC_PIVOTS - 1) {
      break;
    }

    activeTopic = await generateReplacementTopic(llmClient, originalTopic, {
      usedTopics,
      existingPrompts: [...existingPrompts, ...questions.map((candidate) => candidate.prompt)],
    });
    usedTopics.push(activeTopic);
  }

  if (questions.length < MIN_QUESTIONS_PER_TOPIC) {
    throw new Error(`LLM response only produced ${questions.length} new unique questions after trying ${usedTopics.length} topic${usedTopics.length === 1 ? '' : 's'}.`);
  }

  return {
    topic: questions.at(-1)?.topic ?? activeTopic,
    questions,
    topicExhausted: questions.length < QUESTION_BATCH_SIZE,
  };
}

export async function generateQuestionsForSingleTopic(llmClient, topic, { count, existingPrompts = [], seenPrompts = new Set() } = {}) {
  const questions = [];
  const seenFacts = new Set();
  const seenFactTexts = [];
  const failedFacts = new Set();
  const failedFactTexts = [];

  const facts = await generateFacts(llmClient, topic, {
    count,
    existingPrompts,
    usedFacts: [...seenFactTexts, ...failedFactTexts],
    attempt: 1,
  });

  for (const fact of facts) {
    const factKey = questionKey(fact);
    if (seenFacts.has(factKey) || failedFacts.has(factKey)) {
      continue;
    }

    seenFacts.add(factKey);
    seenFactTexts.push(fact);

    const question = await generateQuestionForFact(llmClient, topic, fact, {
      existingPrompts: [...existingPrompts, ...questions.map((candidate) => candidate.prompt)],
      attempt: 1,
    });

    if (!question || seenPrompts.has(questionKey(question.prompt))) {
      failedFacts.add(factKey);
      failedFactTexts.push(fact);
      continue;
    }

    const answers = await generateAnswersForQuestion(llmClient, topic, fact, question.prompt);
    if (answers.length < 4) {
      failedFacts.add(factKey);
      failedFactTexts.push(fact);
      continue;
    }

    seenPrompts.add(questionKey(question.prompt));
    questions.push({
      prompt: question.prompt,
      answers,
    });

    if (questions.length >= count) {
      break;
    }
  }

  return questions;
}

export async function generateFacts(llmClient, topic, { count, existingPrompts = [], usedFacts = [], attempt = 1 } = {}) {
  const data = await llmClient.generateJson({
    system: questionsSystemPrompt,
    user: buildFactsPrompt(topic, count, existingPrompts, usedFacts, attempt),
    temperature: attempt === 1 ? 0.8 : 0.95,
  });

  return normalizeFacts(data).slice(0, count);
}

export async function generateReplacementTopic(llmClient, originalTopic, { usedTopics = [], existingPrompts = [] } = {}) {
  const data = await llmClient.generateJson({
    system: topicSystemPrompt,
    user: [
      `The topic "${usedTopics.at(-1) ?? originalTopic}" is not producing enough unique questions.`,
      `Create one fresh broad kid-friendly real-world replacement topic that is related to "${originalTopic}" but broad enough for new false-answer trivia questions.`,
      usedTopics.length ? `Avoid these topics: ${usedTopics.map((candidate) => `"${candidate}"`).join('; ')}.` : '',
      existingPrompts.length ? `Avoid topics that would repeat these prompts: ${existingPrompts.map((prompt) => `"${prompt}"`).join('; ')}.` : '',
      'Use this JSON shape:',
      '{"topic":"fresh topic"}',
    ].filter(Boolean).join(' '),
    temperature: 1,
  });

  return normalizeSingleTopic(data) ?? `${originalTopic} remix ${usedTopics.length + 1}`;
}

export async function generateQuestionForFact(llmClient, topic, fact, { existingPrompts = [], attempt = 1 } = {}) {
  const data = await llmClient.generateJson({
    system: questionsSystemPrompt,
    user: buildQuestionPrompt(topic, fact, existingPrompts, attempt),
    temperature: attempt === 1 ? 0.85 : 1,
  });

  return normalizeQuestionPrompt(data);
}

export async function generateAnswersForQuestion(llmClient, topic, fact, prompt) {
  const data = await llmClient.generateJson({
    system: answersSystemPrompt,
    user: [
      `Topic: "${topic}".`,
      `Source fact or subtopic: "${fact}".`,
      `Question: "${prompt}".`,
      'Create exactly 4 plausible answer choices. Exactly one must be factually false.',
      'The rank 1 answer must be the only incorrect answer and should clearly contradict the source fact, the topic, or common real-world knowledge.',
      'Set ranks 2, 3, and 4 only on answers that are factually true for the question.',
      'Before returning JSON, silently verify that rank 1 is false and ranks 2-4 are true. Do not explain the verification.',
      'Use this JSON shape:',
      '{"answers":[{"text":"answer text","rank":1},{"text":"answer text","rank":2},{"text":"answer text","rank":3},{"text":"answer text","rank":4}]}',
    ].join(' '),
    temperature: 0.65,
  });

  return normalizeAnswers(data?.answers ?? data);
}

export async function generateQuestionsLegacy(llmClient, topic, { existingPrompts = [] } = {}) {
  const cleanTopic = normalizeSelectedTopic(topic);
  const questions = [];
  const seenPrompts = new Set(existingPrompts.map(questionKey));

  for (let attempt = 1; attempt <= MAX_QUESTION_ATTEMPTS && questions.length < QUESTION_BATCH_SIZE; attempt += 1) {
    const needed = QUESTION_BATCH_SIZE - questions.length;
    const data = await llmClient.generateJson({
      system: questionsSystemPrompt,
      user: buildQuestionsPrompt(cleanTopic, needed, [...existingPrompts.map((prompt) => ({ prompt })), ...questions], attempt),
      temperature: attempt === 1 ? 0.95 : 1,
    });
    const batch = normalizeQuestionBatch(data);

    for (const question of batch) {
      const key = questionKey(question.prompt);
      if (seenPrompts.has(key)) {
        continue;
      }

      seenPrompts.add(key);
      questions.push({
        ...question,
        id: `q-${questions.length + 1}`,
      });
    }
  }

  if (questions.length < QUESTION_BATCH_SIZE) {
    throw new Error(`LLM response for "${cleanTopic}" only produced ${questions.length} new unique questions after ${MAX_QUESTION_ATTEMPTS} attempts.`);
  }

  return {
    topic: cleanTopic,
    questions,
  };
}

export function normalizeTopics(data) {
  const rawTopics = Array.isArray(data?.topics) ? data.topics : [];
  const topics = rawTopics
    .map((topic) => String(topic).trim())
    .filter(Boolean)
    .slice(0, TOPIC_COUNT);

  if (topics.length < 3) {
    throw new Error('LLM response did not include at least 3 topics.');
  }

  return topics;
}

export function normalizeSingleTopic(data) {
  const topic = String(data?.topic ?? '').trim();
  if (!topic || topic.length < 3 || topic.length > 80) {
    return undefined;
  }

  return topic;
}

export function normalizeQuestions(data, selectedTopic) {
  const questions = uniqueQuestions(normalizeQuestionBatch(data));

  if (questions.length < QUESTION_BATCH_SIZE) {
    throw new Error(`LLM response for "${selectedTopic}" did not include at least ${QUESTION_BATCH_SIZE} unique questions.`);
  }

  return questions.slice(0, QUESTION_BATCH_SIZE).map((question, index) => ({
    ...question,
    id: `q-${index + 1}`,
  }));
}

export function normalizeQuestionBatch(data) {
  const rawQuestions = Array.isArray(data?.questions) ? data.questions : [];
  return rawQuestions
    .map((question) => normalizeQuestion(question))
    .filter(Boolean);
}

export function normalizeFacts(data) {
  const rawFacts = Array.isArray(data?.facts)
    ? data.facts
    : Array.isArray(data?.subtopics)
      ? data.subtopics
      : [];

  return uniqueStrings(rawFacts)
    .map((fact) => fact.slice(0, 120))
    .filter((fact) => fact.length >= 3);
}

export function normalizeQuestionPrompt(data) {
  const prompt = String(data?.prompt ?? data?.question ?? '').trim();
  if (!prompt || prompt.length < 8 || prompt.length > 180) {
    return undefined;
  }

  return { prompt };
}

function normalizeQuestion(question) {
  const prompt = String(question?.prompt ?? question?.question ?? '').trim();
  const rawAnswers = Array.isArray(question?.answers) ? question.answers : [];

  if (!prompt || rawAnswers.length < 4) {
    return undefined;
  }

  const answers = rawAnswers
    .map((answer, answerIndex) => ({
      text: String(answer?.text ?? answer?.answer ?? answer).trim(),
      rank: Number.isInteger(Number(answer?.rank)) ? Number(answer.rank) : answerIndex + 1,
    }))
    .filter((answer) => answer.text)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 4)
    .map((answer, answerIndex) => ({
      text: answer.text,
      rank: answerIndex + 1,
    }));

  if (answers.length < 4) {
    return undefined;
  }

  return {
    prompt,
    answers,
  };
}

function normalizeAnswers(data) {
  const rawAnswers = Array.isArray(data) ? data : [];
  const answers = rawAnswers
    .map((answer, answerIndex) => ({
      text: String(answer?.text ?? answer?.answer ?? answer).trim(),
      rank: Number.isInteger(Number(answer?.rank)) ? Number(answer.rank) : answerIndex + 1,
    }))
    .filter((answer) => answer.text && answer.text.length <= 120);
  const seen = new Set();

  return answers
    .sort((a, b) => a.rank - b.rank)
    .filter((answer) => {
      const key = questionKey(answer.text);
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, 4)
    .map((answer, answerIndex) => ({
      text: answer.text,
      rank: answerIndex + 1,
    }));
}

function uniqueQuestions(questions) {
  const seenPrompts = new Set();
  const unique = [];

  for (const question of questions) {
    const key = questionKey(question.prompt);
    if (seenPrompts.has(key)) {
      continue;
    }

    seenPrompts.add(key);
    unique.push(question);
  }

  return unique;
}

function buildQuestionsPrompt(topic, needed, existingQuestions, attempt) {
  const avoid = existingQuestions.length
    ? `Avoid these existing prompts: ${existingQuestions.map((question) => `"${question.prompt}"`).join('; ')}.`
    : '';

  return [
    `Create ${needed} new questions for the topic "${topic}".`,
    attempt > 1 ? `This is follow-up request ${attempt}; only return questions that are meaningfully different from the existing prompts.` : '',
    avoid,
    'Use this JSON shape:',
    '{"topic":"selected topic","questions":[{"prompt":"question text","answers":[{"text":"answer text","rank":1},{"text":"answer text","rank":2},{"text":"answer text","rank":3},{"text":"answer text","rank":4}]}]}.',
    'Make answers short enough to read aloud quickly.',
  ].filter(Boolean).join(' ');
}

function buildFactsPrompt(topic, count, existingPrompts, usedFacts, attempt) {
  const avoidPrompts = existingPrompts.length
    ? `Avoid facts that would lead to these already-used prompts: ${existingPrompts.map((prompt) => `"${prompt}"`).join('; ')}.`
    : '';
  const avoidFacts = usedFacts.length
    ? `Avoid these facts or subtopics: ${usedFacts.map((fact) => `"${fact}"`).join('; ')}.`
    : '';

  return [
    `Create ${count} distinct facts or subtopics under the kid-friendly real-world topic "${topic}".`,
    'Prefer concrete, easy-to-check true facts familiar to kids or families.',
    'Each fact or subtopic must support a trivia question where one answer can be clearly false and three answers can be clearly true.',
    attempt > 1 ? 'This is a retry; make the facts more specific and different.' : '',
    avoidPrompts,
    avoidFacts,
    'Use this JSON shape:',
    '{"facts":["specific fact or subtopic","specific fact or subtopic"]}',
  ].filter(Boolean).join(' ');
}

function buildQuestionPrompt(topic, fact, existingPrompts, attempt) {
  const avoid = existingPrompts.length
    ? `Avoid these already-used prompts: ${existingPrompts.map((prompt) => `"${prompt}"`).join('; ')}.`
    : '';

  return [
    `Topic: "${topic}".`,
    `Source fact or subtopic: "${fact}".`,
    'Create exactly one question based on that fact.',
    'The question should ask players to identify the one answer that is false, incorrect, or does not belong.',
    attempt > 1 ? 'This is a retry; make it distinct from earlier prompts.' : '',
    avoid,
    'Use this JSON shape:',
    '{"prompt":"question text"}',
  ].filter(Boolean).join(' ');
}

function questionKey(prompt) {
  return prompt
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function uniqueStrings(values) {
  const seen = new Set();
  const unique = [];

  for (const value of values) {
    const text = String(value).trim();
    const key = questionKey(text);
    if (!text || seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push(text);
  }

  return unique;
}

function normalizeSelectedTopic(topic) {
  if (typeof topic !== 'string' || topic.trim() === '') {
    const error = new Error('A topic is required.');
    error.statusCode = 400;
    throw error;
  }

  return topic.trim().slice(0, 80);
}
