/**
 * Generation Identity System — colors, icons, and badges per generation.
 *
 * Every weapon, ability, hero, and UI element tied to a generation
 * uses these constants for consistent visual identity.
 */

/** Generation identifier */
export type GenerationId = 'boomer' | 'gen-x' | 'millennial' | 'gen-z';

/** Generation visual identity */
export interface IGenerationIdentity {
  readonly id: GenerationId;
  readonly name: string;
  readonly shortName: string;
  readonly icon: string;
  readonly color: number;
  readonly colorHex: string;
  readonly colorLight: string;
  readonly colorDark: string;
  readonly tagline: string;
}

/** All generation identities */
export const GENERATIONS: Record<GenerationId, IGenerationIdentity> = {
  'boomer': {
    id: 'boomer',
    name: 'Boomer',
    shortName: 'B',
    icon: '🏠',
    color: 0xcc9944,
    colorHex: '#cc9944',
    colorLight: '#eebb66',
    colorDark: '#886622',
    tagline: 'The Greatest Generation of Wealth',
  },
  'gen-x': {
    id: 'gen-x',
    name: 'Gen X',
    shortName: 'X',
    icon: '📼',
    color: 0x6688aa,
    colorHex: '#6688aa',
    colorLight: '#88aacc',
    colorDark: '#446688',
    tagline: 'The Forgotten Middle Child',
  },
  'millennial': {
    id: 'millennial',
    name: 'Millennial',
    shortName: 'M',
    icon: '📱',
    color: 0xcc6688,
    colorHex: '#cc6688',
    colorLight: '#ee88aa',
    colorDark: '#aa4466',
    tagline: 'Disrupting the Status Quo',
  },
  'gen-z': {
    id: 'gen-z',
    name: 'Gen Z',
    shortName: 'Z',
    icon: '⚡',
    color: 0x8866cc,
    colorHex: '#8866cc',
    colorLight: '#aa88ee',
    colorDark: '#664499',
    tagline: 'Born Into the Algorithm',
  },
};

/** Map weapon ID to its generation */
export const WEAPON_GENERATION: Record<string, GenerationId> = {
  // Boomer
  'record-player': 'boomer',
  'rotary-phone': 'boomer',
  'pocket-watch': 'boomer',
  'golf-club': 'boomer',
  'tv-dinner': 'boomer',
  'lawn-sprinkler': 'boomer',
  // Gen X
  'floppy-disk': 'gen-x',
  'house-key': 'gen-x',
  'cassette-tape': 'gen-x',
  'beeper': 'gen-x',
  // Millennial
  'modem': 'millennial',
  'ikea-manual': 'millennial',
  'selfie-stick': 'millennial',
  // Gen Z
  'fidget-spinner': 'gen-z',
  'energy-drink': 'gen-z',
  'ring-light': 'gen-z',
};

/** Map ability ID to its generation */
export const ABILITY_GENERATION: Record<string, GenerationId> = {
  // Boomer
  'lawn-maintenance': 'boomer',
  'grill-master': 'boomer',
  'mixtape-mastery': 'boomer',
  'social-security': 'boomer',
  'side-hustle': 'boomer',
  'bootstraps': 'boomer',
  'woodstock-spirit-ability': 'boomer',
  'neighborhood-bbq': 'boomer',
  // Gen X
  'latchkey-kid': 'gen-x',
  'mixtape-side-a': 'gen-x',
  'on-call': 'gen-x',
  'reality-bites': 'gen-x',
  'flannel-armor': 'gen-x',
  'stranger-danger': 'gen-x',
  'slacker-dividend': 'gen-x',
  'whatever': 'gen-x',
  // Millennial
  'ok-boomer': 'millennial',
  'avocado-toast': 'millennial',
  'hustle-culture': 'millennial',
  'quiet-quitting': 'millennial',
  'student-debt': 'millennial',
  'participation-points': 'millennial',
  'side-income': 'millennial',
  'fomo': 'millennial',
  // Gen Z
  'doomscrolling': 'gen-z',
  'tiktok-dance': 'gen-z',
  'sprinkler-run': 'gen-z',
  'energy-rush': 'gen-z',
  'ring-light-glow': 'gen-z',
  'cancel-culture': 'gen-z',
  'crypto-bro': 'gen-z',
  'infinite-loop': 'gen-z',
};

/**
 * Get a generation's color as a CSS-friendly hex string.
 */
export function getGenColor(genName: string): string {
  const normalized = genName.toLowerCase().replace(' ', '-');
  if (normalized === 'boomer' || normalized === 'b') return GENERATIONS.boomer.colorHex;
  if (normalized === 'gen-x' || normalized === 'gen x' || normalized === 'x') return GENERATIONS['gen-x'].colorHex;
  if (normalized === 'millennial' || normalized === 'm') return GENERATIONS.millennial.colorHex;
  if (normalized === 'gen-z' || normalized === 'gen z' || normalized === 'z') return GENERATIONS['gen-z'].colorHex;
  return '#888888';
}

/**
 * Get a generation's icon emoji.
 */
export function getGenIcon(genName: string): string {
  const normalized = genName.toLowerCase().replace(' ', '-');
  if (normalized === 'boomer') return GENERATIONS.boomer.icon;
  if (normalized === 'gen-x' || normalized === 'gen x') return GENERATIONS['gen-x'].icon;
  if (normalized === 'millennial') return GENERATIONS.millennial.icon;
  if (normalized === 'gen-z' || normalized === 'gen z') return GENERATIONS['gen-z'].icon;
  return '❓';
}

/**
 * Create a small HTML badge element for a generation.
 */
export function createGenBadge(genName: string): string {
  const color = getGenColor(genName);
  const icon = getGenIcon(genName);
  return `<span style="
    display: inline-flex; align-items: center; gap: 2px;
    background: ${color}33; color: ${color};
    border: 1px solid ${color}55; border-radius: 3px;
    padding: 1px 4px; font-size: 8px; font-weight: bold;
  ">${icon} ${genName}</span>`;
}
