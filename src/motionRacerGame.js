export const MOTION_RACER_THEMES = [
  {
    id: 'garden-speedway',
    name: 'Garden Speedway',
    sky: '#9fd6ff',
    road: '#4f7f58',
    rail: '#f4c542',
    kart: '#e4567a',
    obstacle: 'Flower pots',
  },
  {
    id: 'moon-cookie-run',
    name: 'Moon Cookie Run',
    sky: '#18243a',
    road: '#776fa1',
    rail: '#fff6c7',
    kart: '#65c7b8',
    obstacle: 'Cookie craters',
  },
  {
    id: 'pillow-fort-grand-prix',
    name: 'Pillow Fort Grand Prix',
    sky: '#f7d6b5',
    road: '#6c8aa3',
    rail: '#ff9f3f',
    kart: '#6d5dfc',
    obstacle: 'Blanket bumps',
  },
  {
    id: 'rainbow-boardwalk',
    name: 'Rainbow Boardwalk',
    sky: '#b7e58b',
    road: '#2f8f7d',
    rail: '#b479f2',
    kart: '#f26f4f',
    obstacle: 'Bubble cones',
  },
];

export function normalizeMotionRacerTheme(themeId) {
  const id = String(themeId ?? '').trim().toLowerCase();
  return MOTION_RACER_THEMES.find((theme) => theme.id === id) ?? MOTION_RACER_THEMES[0];
}
