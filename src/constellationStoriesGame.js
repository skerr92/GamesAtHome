export const CONSTELLATION_THEMES = [
  'Brave helpers',
  'Ocean dreams',
  'Forest friends',
  'Space picnic',
  'Tiny inventors',
  'Kindness quest',
];

const MIN_STARS = 3;
const MAX_STARS = 7;

const constellationSystemPrompt = [
  'You write short, gentle constellation myths for a family game.',
  'Stories must be kid-friendly, hopeful, imaginative, and non-scary.',
  'Avoid real astronomy claims, religion, politics, romance, danger, cruelty, and adult themes.',
  'Return only JSON. Do not include markdown.',
].join(' ');

export async function createConstellationStory(llmClient, { theme, stars } = {}) {
  const cleanTheme = normalizeConstellationTheme(theme);
  const cleanStars = normalizeStarSelection(stars);
  let data;

  try {
    data = await generateConstellationJson(llmClient, cleanTheme, cleanStars);
  } catch (error) {
    if (!isRecoverableLlmError(error)) {
      throw error;
    }

    try {
      data = await generateSimpleConstellationJson(llmClient, cleanTheme, cleanStars);
    } catch {
      return fallbackConstellationStory(cleanTheme, cleanStars);
    }
  }

  return normalizeConstellationStory(data, { theme: cleanTheme, stars: cleanStars });
}

async function generateConstellationJson(llmClient, theme, stars) {
  return llmClient.generateJson({
    system: constellationSystemPrompt,
    user: [
      `Theme: "${theme}".`,
      `The player connected ${stars.length} stars in this order: ${formatStars(stars)}.`,
      'Invent a pretend constellation from the shape.',
      'Write a title, a short story of 45 to 85 words, and one gentle sky message.',
      'Use concrete, kid-friendly images and make the connected stars feel like part of the story.',
      'Return exactly this JSON object:',
      '{"title":"constellation name","story":"short story","message":"gentle sky message"}',
    ].join(' '),
    temperature: 0.8,
  });
}

async function generateSimpleConstellationJson(llmClient, theme, stars) {
  return llmClient.generateJson({
    system: 'Write gentle kid-friendly constellation stories. Return only JSON.',
    user: [
      `Theme: ${theme}.`,
      `${stars.length} connected stars.`,
      'Return one JSON object with keys title, story, message.',
      'Story: 2 short sentences. Message: 1 short sentence.',
      '{"title":"The Star Shape","story":"Two short sentences.","message":"One short sentence."}',
    ].join(' '),
    temperature: 0.65,
  });
}

export function normalizeConstellationTheme(theme) {
  const cleanTheme = String(theme ?? '').trim().replace(/\s+/g, ' ');
  if (CONSTELLATION_THEMES.some((option) => option.toLowerCase() === cleanTheme.toLowerCase())) {
    return CONSTELLATION_THEMES.find((option) => option.toLowerCase() === cleanTheme.toLowerCase());
  }

  return cleanTheme.slice(0, 50) || CONSTELLATION_THEMES[0];
}

export function normalizeStarSelection(stars) {
  if (!Array.isArray(stars)) {
    throw badRequest(`Choose ${MIN_STARS} to ${MAX_STARS} stars.`);
  }

  const seen = new Set();
  const normalized = stars
    .map((star, index) => ({
      id: String(star?.id ?? `star-${index + 1}`).trim().slice(0, 20),
      x: clampNumber(star?.x, -5, 5),
      y: clampNumber(star?.y, -3.5, 3.5),
    }))
    .filter((star) => {
      if (!star.id || seen.has(star.id)) {
        return false;
      }

      seen.add(star.id);
      return true;
    });

  if (normalized.length < MIN_STARS || normalized.length > MAX_STARS) {
    throw badRequest(`Choose ${MIN_STARS} to ${MAX_STARS} stars.`);
  }

  return normalized;
}

export function normalizeConstellationStory(data, { theme, stars } = {}) {
  const fallbackTitle = `${theme ?? 'Kind'} Stars`;
  const starCount = Array.isArray(stars) ? stars.length : 0;

  return {
    title: normalizeText(data?.title ?? data?.name, fallbackTitle, 70),
    story: normalizeText(
      data?.story ?? data?.constellationStory ?? data?.description ?? data?.text,
      `The ${fallbackTitle} twinkled awake when ${starCount || 'several'} stars joined hands across the sky. Their bright path reminded every watcher that small lights can make a wonderful picture together.`,
      700,
    ),
    message: normalizeText(data?.message ?? data?.lesson ?? data?.moral, 'Small lights shine brighter together.', 120),
    theme: theme ?? CONSTELLATION_THEMES[0],
    starCount,
  };
}

function fallbackConstellationStory(theme, stars) {
  return normalizeConstellationStory({}, { theme, stars });
}

function isRecoverableLlmError(error) {
  return error?.statusCode === 502
    || /LLM response|malformed JSON|JSON content|valid JSON/i.test(String(error?.message ?? ''));
}

function normalizeText(value, fallback, maxLength) {
  const clean = String(value ?? '').trim().replace(/\s+/g, ' ');
  return (clean || fallback).slice(0, maxLength);
}

function clampNumber(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.min(max, Math.max(min, number));
}

function formatStars(stars) {
  return stars
    .map((star, index) => `${index + 1}. ${star.id} at x ${star.x.toFixed(2)}, y ${star.y.toFixed(2)}`)
    .join('; ');
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
