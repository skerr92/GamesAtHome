import crypto from 'node:crypto';

const TURN_LIMIT = 12;
const THEME_OPTIONS = ['Enchanted forest', 'Space rescue', 'Undersea kingdom', 'Dinosaur island', 'Tiny heroes'];

const adventureSystemPrompt = [
  'You write kid-friendly interactive text adventures for families.',
  'Keep stories gentle, imaginative, hopeful, and non-scary.',
  'Never include graphic violence, adult themes, romance, politics, or cruelty.',
  'Return only JSON. Do not include markdown.',
].join(' ');

export function createAdventureStore() {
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
  };
}

export async function startTextAdventure(llmClient, { theme, adventurerName, characterType } = {}) {
  const cleanTheme = normalizeTheme(theme);
  const cleanName = normalizeAdventurerName(adventurerName);
  const cleanCharacterType = normalizeCharacterType(characterType);
  const story = await generateAdventureStory(llmClient, {
    theme: cleanTheme,
    adventurerName: cleanName,
    characterType: cleanCharacterType,
  });
  const choices = await generateAdventureChoices(llmClient, {
    theme: cleanTheme,
    adventurerName: cleanName,
    characterType: cleanCharacterType,
    story,
  });

  const turn = normalizeAdventureTurn({ story, choices });
  return {
    theme: cleanTheme,
    adventurerName: cleanName,
    characterType: cleanCharacterType,
    turnsRemaining: TURN_LIMIT,
    history: [turn],
    current: turn,
    ended: false,
  };
}

export async function continueTextAdventure(llmClient, game, choiceId) {
  const choice = selectedChoice(game.current?.choices ?? [], choiceId);
  const ending = game.turnsRemaining <= 1;
  const story = await generateAdventureStory(llmClient, {
    theme: game.theme,
    adventurerName: game.adventurerName,
    characterType: game.characterType,
    history: game.history,
    choice,
    ending,
  });
  const choices = ending
    ? []
    : await generateAdventureChoices(llmClient, {
      theme: game.theme,
      adventurerName: game.adventurerName,
      characterType: game.characterType,
      story,
      history: game.history,
    });

  const turn = normalizeAdventureTurn({ story, choices, ended: ending }, { allowEnding: ending });
  game.turnsRemaining = Math.max(0, game.turnsRemaining - 1);
  game.ended = turn.ended || game.turnsRemaining <= 0;
  game.history.push({
    ...turn,
    selectedChoice: choice.text,
  });
  game.current = turn;
  return game;
}

export async function generateAdventureStory(llmClient, {
  theme,
  adventurerName,
  characterType,
  history = [],
  choice,
  ending = false,
}) {
  const data = await llmClient.generateJson({
    system: adventureSystemPrompt,
    user: [
      `Theme: "${theme}".`,
      `Adventurer name: "${adventurerName}".`,
      `Character type: "${characterType}".`,
      history.length ? `Previous story summary: ${formatHistory(history)}.` : '',
      choice ? `Chosen action: "${choice.text}".` : '',
      history.length
        ? 'Continue the kid-friendly adventure in one short paragraph.'
        : 'Write the start of a kid-friendly text adventure in one short paragraph.',
      history.length ? 'Keep the paragraph between 35 and 85 words.' : 'Keep the paragraph between 45 and 95 words.',
      ending
        ? 'Bring this adventure to a satisfying gentle ending.'
        : 'End with a moment where the adventurer can choose what to do next.',
      'Use this JSON shape:',
      '{"story":"one paragraph"}',
    ].filter(Boolean).join(' '),
    temperature: history.length ? 0.8 : 0.85,
  });

  return normalizeAdventureStory(data);
}

export async function generateAdventureChoices(llmClient, {
  theme,
  adventurerName,
  characterType,
  story,
  history = [],
}) {
  const data = await llmClient.generateJson({
    system: adventureSystemPrompt,
    user: [
      `Theme: "${theme}".`,
      `Adventurer name: "${adventurerName}".`,
      `Character type: "${characterType}".`,
      history.length ? `Previous story summary: ${formatHistory(history)}.` : '',
      `Current story paragraph: "${story}".`,
      'Create exactly two short next-action choices for what the adventurer can do next.',
      'Choices should be kid-friendly, active, meaningfully different, and 12 words or fewer.',
      'Do not continue the story. Return choices only.',
      'Use this JSON shape:',
      '{"choices":[{"id":"a","text":"choice text"},{"id":"b","text":"choice text"}]}',
    ].filter(Boolean).join(' '),
    temperature: 0.75,
  });

  return normalizeChoices(data?.choices ?? data);
}

export function publicAdventureState(game) {
  return {
    gameId: game.id,
    theme: game.theme,
    adventurerName: game.adventurerName,
    characterType: game.characterType,
    turnsRemaining: game.turnsRemaining,
    story: game.current.story,
    choices: game.ended ? [] : game.current.choices,
    ended: game.ended,
  };
}

export function normalizeTheme(theme) {
  const cleanTheme = String(theme ?? '').trim();
  if (THEME_OPTIONS.some((option) => option.toLowerCase() === cleanTheme.toLowerCase())) {
    return cleanTheme;
  }

  return cleanTheme.slice(0, 50) || 'Enchanted forest';
}

export function normalizeAdventurerName(adventurerName) {
  const cleanName = String(adventurerName ?? '').trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2) {
    const error = new Error('Adventurer name is required.');
    error.statusCode = 400;
    throw error;
  }

  return cleanName.slice(0, 40);
}

export function normalizeCharacterType(characterType) {
  const cleanType = String(characterType ?? '').trim().replace(/\s+/g, ' ');
  if (cleanType.length < 2) {
    const error = new Error('Character type is required.');
    error.statusCode = 400;
    throw error;
  }

  return cleanType.slice(0, 60);
}

export function normalizeAdventureTurn(data, { allowEnding = false } = {}) {
  const story = normalizeAdventureStory(data);
  const rawChoices = Array.isArray(data?.choices) ? data.choices : [];
  const ended = allowEnding && (data?.ended === true || rawChoices.length === 0);
  const choices = ended ? [] : normalizeChoices(rawChoices);

  return {
    story,
    choices,
    ended,
  };
}

export function normalizeAdventureStory(data) {
  const story = String(data?.story ?? data?.paragraph ?? data).trim().replace(/\s+/g, ' ');
  if (story.length < 20) {
    throw new Error('LLM response did not include a usable story paragraph.');
  }

  return story.slice(0, 700);
}

function normalizeChoices(rawChoices) {
  const choices = rawChoices
    .map((choice, index) => ({
      id: String(choice?.id ?? ['a', 'b'][index] ?? index + 1).trim().toLowerCase().slice(0, 12),
      text: String(choice?.text ?? choice?.choice ?? choice).trim().replace(/\s+/g, ' ').slice(0, 120),
    }))
    .filter((choice) => choice.text)
    .slice(0, 2);

  if (choices.length !== 2) {
    throw new Error('LLM response did not include exactly 2 choices.');
  }

  return choices.map((choice, index) => ({
    id: ['a', 'b'][index],
    text: choice.text,
  }));
}

function selectedChoice(choices, choiceId) {
  const choice = choices.find((candidate) => candidate.id === choiceId);
  if (!choice) {
    const error = new Error('Choose one of the available actions.');
    error.statusCode = 400;
    throw error;
  }

  return choice;
}

function formatHistory(history) {
  return history
    .slice(-4)
    .map((turn) => {
      const selected = turn.selectedChoice ? ` Choice: ${turn.selectedChoice}` : '';
      return `${turn.story}${selected}`;
    })
    .join(' ');
}
