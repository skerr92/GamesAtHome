const DEFAULT_POTION_COLOR = '#7a4dd8';

export const POTION_INGREDIENTS = [
  {
    id: 'moonberry',
    name: 'Moonberry',
    color: '#6d5dfc',
    description: 'A sleepy blue berry that glows when it is stirred.',
  },
  {
    id: 'sparkle-salt',
    name: 'Sparkle Salt',
    color: '#f4c542',
    description: 'Golden crystals that pop like tiny stars.',
  },
  {
    id: 'cloudmint',
    name: 'Cloudmint',
    color: '#65c7b8',
    description: 'A cool mint leaf that makes the potion puff softly.',
  },
  {
    id: 'dragonfruit-peel',
    name: 'Dragonfruit Peel',
    color: '#e4567a',
    description: 'A bright peel with a brave, fizzy smell.',
  },
  {
    id: 'giggle-fern',
    name: 'Giggle Fern',
    color: '#54a85a',
    description: 'A curly fern that wiggles when anyone laughs.',
  },
  {
    id: 'starlight-sugar',
    name: 'Starlight Sugar',
    color: '#b479f2',
    description: 'Purple sugar that twinkles on the spoon.',
  },
  {
    id: 'sunbeam-honey',
    name: 'Sunbeam Honey',
    color: '#ff9f3f',
    description: 'A warm golden drop that makes the cauldron glow.',
  },
  {
    id: 'bubble-root',
    name: 'Bubble Root',
    color: '#4fb7e8',
    description: 'A knobby root that sends round bubbles racing upward.',
  },
  {
    id: 'velvet-moss',
    name: 'Velvet Moss',
    color: '#2f8f7d',
    description: 'A soft green tuft that makes every swirl look extra smooth.',
  },
  {
    id: 'pepper-pearl',
    name: 'Pepper Pearl',
    color: '#f26f4f',
    description: 'A tiny orange pearl that adds a silly sneezy sparkle.',
  },
];

const potionSystemPrompt = [
  'You invent gentle, kid-friendly magical potion results for a family game.',
  'Keep every result playful, safe, non-scary, and suitable for children.',
  'Potion effects should be pretend and whimsical, never medical, dangerous, mean, or realistic advice.',
  'Return only JSON. Do not include markdown.',
].join(' ');

export async function mixPotion(llmClient, { ingredients } = {}) {
  const selected = normalizeIngredientSelection(ingredients);
  const data = await llmClient.generateJson({
    system: potionSystemPrompt,
    user: [
      'Create a pretend potion result from these ingredients:',
      selected.map((ingredient) => `${ingredient.name}: ${ingredient.description}`).join(' '),
      'Use a short funny name, one pretend effect, and a one or two sentence reveal.',
      'Do not mention danger, illness, medicine, explosions, eating the potion, or real instructions.',
      'Use this JSON shape:',
      '{"name":"potion name","effect":"pretend effect","description":"one or two sentence reveal","color":"#RRGGBB"}',
    ].join(' '),
    temperature: 0.85,
  });

  return normalizePotionResult(data, selected);
}

export function normalizeIngredientSelection(ingredientIds) {
  if (!Array.isArray(ingredientIds)) {
    throw badRequest('Choose 2 or 3 ingredients.');
  }

  const ids = [...new Set(ingredientIds.map((id) => String(id ?? '').trim().toLowerCase()))];
  if (ids.length < 2 || ids.length > 3) {
    throw badRequest('Choose 2 or 3 ingredients.');
  }

  const selected = ids.map((id) => POTION_INGREDIENTS.find((ingredient) => ingredient.id === id));
  if (selected.some((ingredient) => !ingredient)) {
    throw badRequest('Choose ingredients from the potion shelf.');
  }

  return selected;
}

export function normalizePotionResult(data, selectedIngredients = []) {
  const fallbackName = selectedIngredients.length
    ? `${selectedIngredients[0].name} Potion`
    : 'Wonder Potion';
  const fallbackColor = blendIngredientColors(selectedIngredients);

  return {
    name: normalizeText(data?.name, fallbackName, 48),
    effect: normalizeText(data?.effect, 'Makes everything feel extra sparkly for pretend.', 90),
    description: normalizeText(
      data?.description ?? data?.reveal,
      'The potion swirls into a cheerful shimmer and hums a tiny tune.',
      240,
    ),
    color: normalizeHexColor(data?.color, fallbackColor),
    ingredients: selectedIngredients.map(({ id, name, color }) => ({ id, name, color })),
  };
}

export function blendIngredientColors(ingredients) {
  if (!ingredients.length) {
    return DEFAULT_POTION_COLOR;
  }

  const channels = ingredients.reduce((totals, ingredient) => {
    const color = hexToRgb(ingredient.color);
    return [
      totals[0] + color[0],
      totals[1] + color[1],
      totals[2] + color[2],
    ];
  }, [0, 0, 0]);

  return rgbToHex(channels.map((channel) => Math.round(channel / ingredients.length)));
}

function normalizeText(value, fallback, maxLength) {
  const clean = String(value ?? '').trim().replace(/\s+/g, ' ');
  return (clean || fallback).slice(0, maxLength);
}

function normalizeHexColor(value, fallback) {
  const clean = String(value ?? '').trim();
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toLowerCase() : fallback;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(channels) {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
